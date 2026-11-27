import Movie from "../models/movie.js";
import User from "../models/User.js";
import Review from "../models/Review.js";

import {
    generateAIResponse,
    isGeminiQuotaError
} from "./geminiService.js";

import { generateQueryEmbedding } from "./embeddingService.js";
import { searchSimilarMovies } from "./qdrantService.js";
import { getGraphRecommendations } from "./graphRecommendation.service.js";
import { extractMoviePreferences } from "./preferenceExtraction.service.js";
import { getPosterUrl } from "../utils/imageUtils.js";

// Existing hybrid ranking weights.
const WEIGHTS = {
    semantic: 0.45,
    graph: 0.20,
    rating: 0.10,
    genre: 0.10,
    theme: 0.10,
    mood: 0.05
};

// MMR diversity settings.
const DIVERSITY_CONFIG = {
    relevanceWeight: 0.85,
    diversityWeight: 0.15,
    resultLimit: 5
};

const normalize = (value) => {
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(value, 1));
};

const normalizeText = (value) =>
    String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .replace(/-/g, " ")
        .replace(/\s+/g, " ")
        .trim();

const normalizeGenre = (genre) => normalizeText(genre);

const normalizeGraphScore = (score) => {
    if (!Number.isFinite(score) || score <= 0) return 0;
    return score / (score + 10);
};

const parseAIResponse = (response) => {
    if (typeof response !== "string") {
        throw new Error("Invalid AI response format");
    }

    const cleaned = response
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    return JSON.parse(cleaned);
};

// Preference aliases.
const TERM_ALIASES = {
    "feel good": [
        "feel good",
        "feelgood",
        "uplifting",
        "heartwarming",
        "cheerful",
        "inspiring"
    ],

    lighthearted: [
        "lighthearted",
        "feel good",
        "cheerful",
        "fun",
        "playful"
    ],

    funny: [
        "funny",
        "humorous",
        "comedy",
        "witty",
        "hilarious"
    ],

    friendship: [
        "friendship",
        "friends",
        "male friendship",
        "female friendship",
        "unlikely friendship",
        "childhood friends"
    ],

    family: [
        "family",
        "family relationships",
        "parent child relationship",
        "siblings",
        "family bonds"
    ]
};

// Content exclusion aliases.
const CONTENT_EXCLUSION_ALIASES = {
    violence: [
        "violence",
        "violent",
        "brutality",
        "bloodshed",
        "fighting",
        "fight",
        "gunfight",
        "gun violence",
        "combat",
        "weapon",
        "weapons",
        "shooting",
        "murder",
        "killing",
        "gore",
        "physical assault"
    ],

    gore: [
        "gore",
        "blood",
        "bloodshed",
        "graphic violence",
        "brutality"
    ],

    guns: [
        "gun",
        "guns",
        "gunfight",
        "gun violence",
        "shooting",
        "firearms"
    ],

    weapons: [
        "weapon",
        "weapons",
        "firearms",
        "gun",
        "guns"
    ],

    murder: [
        "murder",
        "killing",
        "homicide",
        "assassination"
    ],

    fighting: [
        "fighting",
        "fight",
        "combat",
        "physical assault"
    ]
};

const CONTENT_EXCLUSION_TERMS = new Set(
    Object.keys(CONTENT_EXCLUSION_ALIASES)
);

const getAliases = (term) => {
    const normalized = normalizeText(term);

    return (
        TERM_ALIASES[normalized] ||
        CONTENT_EXCLUSION_ALIASES[normalized] ||
        [normalized]
    );
};

const containsTerm = (text, term) => {
    const normalizedText = ` ${normalizeText(text)} `;

    if (!normalizedText.trim()) return false;

    return getAliases(term).some((alias) => {
        const normalizedAlias = normalizeText(alias);

        return (
            normalizedAlias &&
            normalizedText.includes(` ${normalizedAlias} `)
        );
    });
};

const getMovieSearchText = (movie) => [
    ...(movie.keywords || []),
    movie.overview || ""
].join(" ");

const calculatePreferenceMatch = (preferences, movieText) => {
    if (!preferences.length) {
        return {
            score: 0.5,
            matched: []
        };
    }

    const matched = preferences.filter((term) =>
        containsTerm(movieText, term)
    );

    return {
        score: matched.length / preferences.length,
        matched
    };
};

// Classify explicit exclusions.
const extractExclusions = (userInput, structuredPreferences) => {
    const excludeGenres = new Set();
    const excludeKeywords = new Set();

    const addExclusion = (term) => {
        const normalized = normalizeText(term);

        if (!normalized) return;

        if (CONTENT_EXCLUSION_TERMS.has(normalized)) {
            excludeKeywords.add(normalized);
        } else {
            excludeGenres.add(normalized);
        }
    };

    for (const genre of structuredPreferences.excludeGenres || []) {
        addExclusion(genre);
    }

    for (const keyword of structuredPreferences.excludeKeywords || []) {
        excludeKeywords.add(normalizeText(keyword));
    }

    for (const theme of structuredPreferences.excludeThemes || []) {
        excludeKeywords.add(normalizeText(theme));
    }

    const exclusionPattern =
        /\b(?:without|avoid|avoiding|excluding|exclude|no)\s+([^,.!?]+)/gi;

    const matches = userInput.matchAll(exclusionPattern);

    for (const match of matches) {
        const terms = match[1]
            .split(/\s+(?:or|and)\s+|,/i)
            .map(normalizeText)
            .filter(Boolean);

        for (const term of terms) {
            addExclusion(term);
        }
    }

    return {
        excludeGenres: [...excludeGenres],
        excludeKeywords: [...excludeKeywords]
    };
};

const getMatchedExcludedKeywords = (movieText, excludedKeywords) =>
    excludedKeywords.filter((term) =>
        containsTerm(movieText, term)
    );

// ---------------------------------------------
// DIVERSITY FUNCTIONS
// ---------------------------------------------

// Create a feature set for each movie.
const getMovieFeatures = (movie) => {
    const genres = (movie.genres || [])
        .map(normalizeText)
        .filter(Boolean);

    const keywords = (movie.keywords || [])
        .map(normalizeText)
        .filter(Boolean);

    return {
        genres: new Set(genres),
        keywords: new Set(keywords)
    };
};

// Jaccard similarity between two sets.
const calculateJaccardSimilarity = (setA, setB) => {
    if (!setA.size && !setB.size) return 0;

    const intersection = [...setA].filter((item) =>
        setB.has(item)
    ).length;

    const union = new Set([...setA, ...setB]).size;

    return union ? intersection / union : 0;
};

// Compare two movies using their genres and keywords.
const calculateMovieSimilarity = (movieA, movieB) => {
    const featuresA = getMovieFeatures(movieA);
    const featuresB = getMovieFeatures(movieB);

    const genreSimilarity = calculateJaccardSimilarity(
        featuresA.genres,
        featuresB.genres
    );

    const keywordSimilarity = calculateJaccardSimilarity(
        featuresA.keywords,
        featuresB.keywords
    );

    return (
        genreSimilarity * 0.6 +
        keywordSimilarity * 0.4
    );
};

// Maximum Marginal Relevance selection.
// Select relevant movies while reducing repetition.
const selectDiverseMovies = (rankedMovies, limit = 5) => {
    const selected = [];
    const remaining = [...rankedMovies];

    while (
        selected.length < limit &&
        remaining.length > 0
    ) {
        let bestIndex = 0;
        let bestSelectionScore = -Infinity;
        let bestSimilarity = 0;

        for (let i = 0; i < remaining.length; i++) {
            const candidate = remaining[i];

            let maxSimilarity = 0;

            for (const selectedItem of selected) {
                const similarity = calculateMovieSimilarity(
                    candidate.movie,
                    selectedItem.movie
                );

                maxSimilarity = Math.max(
                    maxSimilarity,
                    similarity
                );
            }

            // First movie is selected using relevance alone.
            const diversityScore = selected.length === 0
                ? 0
                : 1 - maxSimilarity;

            const selectionScore =
                DIVERSITY_CONFIG.relevanceWeight *
                    candidate.finalScore +
                DIVERSITY_CONFIG.diversityWeight *
                    diversityScore;

            if (selectionScore > bestSelectionScore) {
                bestSelectionScore = selectionScore;
                bestIndex = i;
                bestSimilarity = maxSimilarity;
            }
        }

        const [chosen] = remaining.splice(bestIndex, 1);

        chosen.selectionScore = normalize(bestSelectionScore);
        chosen.similarityToSelected = normalize(bestSimilarity);

        selected.push(chosen);
    }

    return selected;
};

// Build a grounded explanation when Gemini's daily quota is exhausted.
// This uses only the candidate's stored metadata and calculated match details.
const buildFallbackReason = (item) => {
    const parts = [];

    if (item.matchedGenres?.length) {
        parts.push(
            `It matches your requested ${item.matchedGenres.join(", ")} genre preference`
        );
    }

    if (item.matchedThemes?.length) {
        parts.push(
            `it includes the theme${item.matchedThemes.length > 1 ? "s" : ""} of ${item.matchedThemes.join(", ")}`
        );
    }

    if (item.matchedMoods?.length) {
        parts.push(
            `its listed metadata matches the ${item.matchedMoods.join(", ")} mood you requested`
        );
    }

    if (item.matchedKeywords?.length) {
        parts.push(
            `it matches the story elements ${item.matchedKeywords.join(", ")}`
        );
    }

    if (parts.length === 0) {
        parts.push(
            "it was retrieved as semantically relevant to your request"
        );
    }

    if (item.graphScore > 0) {
        parts.push(
            "connections to related movies in the movie graph also contributed to its ranking"
        );
    }

    return `${item.movie.title} was recommended because ${parts.join("; ")}.`;
};

// ---------------------------------------------
// MAIN HYBRID RECOMMENDATION SERVICE
// ---------------------------------------------

export const getHybridRecommendations = async (userId, preferences) => {

    // 1. Extract preferences.
    const extracted = await extractMoviePreferences(preferences);

    const structuredPreferences = extracted || {};

    const requestedGenres = (
        structuredPreferences.genres || []
    ).map(normalizeGenre);

    const requestedThemes = (
        structuredPreferences.themes || []
    ).map(normalizeText);

    const requestedMoods = (
        structuredPreferences.moods || []
    ).map(normalizeText);

    const requestedKeywords = (
        structuredPreferences.keywords || []
    ).map(normalizeText);

    const exclusionPreferences = extractExclusions(
        preferences,
        structuredPreferences
    );

    const excludeGenres = exclusionPreferences.excludeGenres;
    const excludeKeywords = exclusionPreferences.excludeKeywords;

    // 2. Build semantic query.
    const semanticQuery = [
        preferences,
        ...(structuredPreferences.genres || []),
        ...(structuredPreferences.themes || []),
        ...(structuredPreferences.moods || []),
        ...(structuredPreferences.keywords || [])
    ].join(" ");

    // 3. Get user profile.
    const user = await User.findById(userId)
        .populate("watchlist", "tmdbId title genres")
        .lean();

    if (!user) {
        throw new Error("User not found");
    }

    const userReviews = await Review.find({ user: userId })
        .populate("movie", "title genres rating")
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();

    const watchlistIds = new Set(
        (user.watchlist || []).map((movie) =>
            String(movie.tmdbId)
        )
    );

    const likedGenres = [
        ...new Set(
            userReviews
                .filter((review) =>
                    review.movie && review.rating >= 8
                )
                .flatMap((review) =>
                    review.movie.genres || []
                )
                .map(normalizeGenre)
        )
    ];

    const dislikedGenres = [
        ...new Set(
            userReviews
                .filter((review) =>
                    review.movie && review.rating <= 4
                )
                .flatMap((review) =>
                    review.movie.genres || []
                )
                .map(normalizeGenre)
        )
    ];

    const userProfile = {
        watchlistMovies: (user.watchlist || []).map(
            (movie) => movie.title
        ),

        likedGenres,
        dislikedGenres,

        reviewHistory: userReviews
            .filter((review) => review.movie)
            .map((review) => ({
                title: review.movie.title,
                rating: review.rating,
                genres: review.movie.genres,
                comment: review.comment
            }))
    };

    // 4. Qdrant semantic retrieval.
    const queryEmbedding = await generateQueryEmbedding(
        semanticQuery
    );

    const similarMovies = await searchSimilarMovies(
        queryEmbedding,
        10
    );

    if (!similarMovies.length) {
        return {
            success: true,
            query: preferences,
            extractedPreferences: structuredPreferences,
            exclusionPreferences,
            count: 0,
            recommendations: []
        };
    }

    // 5. Build candidate map.
    const candidateMap = new Map();

    for (const movie of similarMovies) {
        const tmdbId = Number(movie.tmdbId ?? movie.id);

        if (!Number.isSafeInteger(tmdbId) || tmdbId <= 0) {
            continue;
        }

        candidateMap.set(tmdbId, {
            tmdbId,
            sources: ["Qdrant"],
            qdrantScore: normalize(Number(movie.score)),
            graphScore: 0,
            sharedActors: 0,
            sharedDirectors: 0,
            sharedGenres: 0
        });
    }

    // 6. Neo4j graph retrieval.
    const seedIds = [...candidateMap.keys()].slice(0, 5);

    const graphResults = await Promise.all(
        seedIds.map((tmdbId) =>
            getGraphRecommendations(tmdbId, 10)
        )
    );

    for (const recommendations of graphResults) {
        for (const recommendation of recommendations) {
            const tmdbId = Number(recommendation.tmdbId);

            if (!Number.isSafeInteger(tmdbId) || tmdbId <= 0) {
                continue;
            }

            if (!candidateMap.has(tmdbId)) {
                candidateMap.set(tmdbId, {
                    tmdbId,
                    sources: ["Neo4j"],
                    qdrantScore: 0,
                    graphScore: 0,
                    sharedActors: 0,
                    sharedDirectors: 0,
                    sharedGenres: 0
                });
            }

            const metadata = candidateMap.get(tmdbId);

            if (!metadata.sources.includes("Neo4j")) {
                metadata.sources.push("Neo4j");
            }

            metadata.graphScore +=
                Number(recommendation.score) || 0;

            metadata.sharedActors +=
                Number(recommendation.sharedActors) || 0;

            metadata.sharedDirectors +=
                Number(recommendation.sharedDirectors) || 0;

            metadata.sharedGenres +=
                Number(recommendation.sharedGenres) || 0;
        }
    }

    // 7. Retrieve candidate movies from MongoDB.
    const candidateIds = [...candidateMap.keys()];

    const movies = await Movie.find({
        tmdbId: { $in: candidateIds }
    }).lean();

    // 8. Remove movies already in the watchlist.
    const availableMovies = movies.filter(
        (movie) =>
            !watchlistIds.has(String(movie.tmdbId))
    );

    // 9. Apply hard exclusions.
    const filteredMovies = availableMovies.filter((movie) => {
        const movieGenres = (movie.genres || [])
            .map(normalizeGenre);

        const movieSearchText = getMovieSearchText(movie);

        const hasExcludedGenre = excludeGenres.some(
            (genre) => movieGenres.includes(genre)
        );

        const hasExcludedContent = excludeKeywords.some(
            (keyword) =>
                containsTerm(movieSearchText, keyword)
        );

        return !hasExcludedGenre && !hasExcludedContent;
    });

    if (!filteredMovies.length) {
        return {
            success: true,
            query: preferences,
            extractedPreferences: structuredPreferences,
            exclusionPreferences,
            count: 0,
            message: "No movies matched your preferences and exclusion criteria.",
            recommendations: []
        };
    }

    // 10. Calculate hybrid relevance scores.
    const rankedMovies = filteredMovies.map((movie) => {
        const metadata = candidateMap.get(
            Number(movie.tmdbId)
        );

        const movieGenres = (movie.genres || [])
            .map(normalizeGenre);

        const movieSearchText = getMovieSearchText(movie);

        const semanticScore = metadata.qdrantScore;

        const graphScore = normalizeGraphScore(
            metadata.graphScore
        );

        const numericRating = Number(movie.rating);

        const ratingScore =
            Number.isFinite(numericRating) &&
            numericRating > 0 &&
            numericRating <= 10
                ? numericRating / 10
                : 0.5;

        const matchedGenres = requestedGenres.filter(
            (genre) => movieGenres.includes(genre)
        );

        const genreScore = requestedGenres.length
            ? matchedGenres.length / requestedGenres.length
            : 0.5;

        const themeMatch = calculatePreferenceMatch(
            requestedThemes,
            movieSearchText
        );

        const moodMatch = calculatePreferenceMatch(
            requestedMoods,
            movieSearchText
        );

        const keywordMatch = calculatePreferenceMatch(
            requestedKeywords,
            movieSearchText
        );

        const genreBonus = movieGenres.some(
            (genre) => likedGenres.includes(genre)
        ) ? 0.05 : 0;

        const genrePenalty = movieGenres.some(
            (genre) => dislikedGenres.includes(genre)
        ) ? 0.10 : 0;

        const matchedExcludedTerms =
            getMatchedExcludedKeywords(
                movieSearchText,
                excludeKeywords
            );

        const baseScore =
            semanticScore * WEIGHTS.semantic +
            graphScore * WEIGHTS.graph +
            ratingScore * WEIGHTS.rating +
            genreScore * WEIGHTS.genre +
            themeMatch.score * WEIGHTS.theme +
            moodMatch.score * WEIGHTS.mood;

        const finalScore = normalize(
            baseScore + genreBonus - genrePenalty
        );

        return {
            movie,
            metadata,

            semanticScore,
            graphScore,
            ratingScore,
            genreScore,
            themeScore: themeMatch.score,
            moodScore: moodMatch.score,
            keywordScore: keywordMatch.score,

            matchedGenres,
            matchedThemes: themeMatch.matched,
            matchedMoods: moodMatch.matched,
            matchedKeywords: keywordMatch.matched,
            matchedExcludedTerms,

            finalScore
        };
    });

    // 11. Sort by relevance first.
    rankedMovies.sort(
        (a, b) => b.finalScore - a.finalScore
    );

    // 12. Select relevant AND diverse recommendations.
    const topCandidates = selectDiverseMovies(
        rankedMovies,
        DIVERSITY_CONFIG.resultLimit
    );

    // 13. Prepare candidates for Gemini.
    const movieContext = topCandidates.map((item) => ({
        movieId: item.movie.tmdbId,
        title: item.movie.title,
        overview: item.movie.overview,
        genres: item.movie.genres,
        keywords: item.movie.keywords || [],
        rating: item.movie.rating ?? null,

        scores: {
            semantic: Number(item.semanticScore.toFixed(4)),
            graph: Number(item.graphScore.toFixed(4)),
            rating: Number(item.ratingScore.toFixed(4)),
            genre: Number(item.genreScore.toFixed(4)),
            theme: Number(item.themeScore.toFixed(4)),
            mood: Number(item.moodScore.toFixed(4)),
            keyword: Number(item.keywordScore.toFixed(4)),
            final: Number(item.finalScore.toFixed(4)),
            selection: Number(item.selectionScore.toFixed(4))
        },

        diversity: {
            similarityToPreviouslySelected:
                Number(item.similarityToSelected.toFixed(4))
        },

        matchDetails: {
            matchedGenres: item.matchedGenres,
            matchedThemes: item.matchedThemes,
            matchedMoods: item.matchedMoods,
            matchedKeywords: item.matchedKeywords,
            excludedSignals: item.matchedExcludedTerms
        },

        graphDetails: {
            sharedActors: item.metadata.sharedActors,
            sharedDirectors: item.metadata.sharedDirectors,
            sharedGenres: item.metadata.sharedGenres
        },

        sources: item.metadata.sources
    }));

    // 14. Prepare Gemini explanation prompt.
    const prompt = `
You are CineMind AI, an intelligent movie recommendation assistant.

USER REQUEST:
${preferences}

EXTRACTED PREFERENCES:
${JSON.stringify(structuredPreferences, null, 2)}

EXCLUSION PREFERENCES:
${JSON.stringify(exclusionPreferences, null, 2)}

USER PROFILE:
${JSON.stringify(userProfile, null, 2)}

DIVERSE PRE-RANKED MOVIES:
${JSON.stringify(movieContext, null, 2)}

INSTRUCTIONS:

1. Generate an explanation for every supplied movie.
2. Do not change the movie ranking or order.
3. Do not add or remove movies.
4. Use only the supplied movie IDs.
5. Explain how each movie relates to the user's preferences.
6. Use matched themes, moods and genres when explaining a match.
7. Use only facts supported by the supplied overview and metadata.
8. Do not invent actors, directors, story details or movie facts.
9. Do not claim that a movie avoids an excluded topic unless the supplied metadata supports that claim.
10. Return each movie ID exactly once.

Return valid JSON only:

{
    "recommendations": [
        {
            "movieId": 123456,
            "reason": "Explanation of why this movie matches the user's preferences."
        }
    ]
}
`;

    // 15. Gemini generates explanations only.
    // If the daily Gemini quota is exhausted, use grounded local explanations.
    const reasonMap = new Map();
    let explanationMode = "gemini";

    try {
        const aiResponse = await generateAIResponse(prompt, true);
        const aiResult = parseAIResponse(aiResponse);

        // Validate Gemini explanations.
        for (const item of aiResult.recommendations || []) {
            const id = String(item?.movieId);

            if (
                typeof item?.reason === "string" &&
                item.reason.trim() &&
                !reasonMap.has(id)
            ) {
                reasonMap.set(id, item.reason.trim());
            }
        }
    } catch (error) {
        if (!isGeminiQuotaError(error)) {
            throw error;
        }

        explanationMode = "fallback";

        console.warn(
            "Gemini quota exhausted. Using metadata-based movie explanations."
        );
    }

    // 16. Build final recommendations.
    const recommendations = topCandidates.map((item) => {
        const movie = item.movie;
        const metadata = item.metadata;

        return {
            id: movie._id,
            tmdbId: movie.tmdbId,
            title: movie.title,
            overview: movie.overview,
            genres: movie.genres,
            keywords: movie.keywords || [],

            rating: movie.rating ?? null,
            releaseDate: movie.releaseDate,

            posterUrl: getPosterUrl(movie.posterPath),

            sources: metadata.sources,

            scores: {
                semantic: Number(item.semanticScore.toFixed(4)),
                graph: Number(item.graphScore.toFixed(4)),
                rating: Number(item.ratingScore.toFixed(4)),
                genre: Number(item.genreScore.toFixed(4)),
                theme: Number(item.themeScore.toFixed(4)),
                mood: Number(item.moodScore.toFixed(4)),
                keyword: Number(item.keywordScore.toFixed(4)),
                final: Number(item.finalScore.toFixed(4)),
                selection: Number(item.selectionScore.toFixed(4))
            },

            diversity: {
                similarityToPreviouslySelected:
                    Number(item.similarityToSelected.toFixed(4))
            },

            matchDetails: {
                matchedGenres: item.matchedGenres,
                matchedThemes: item.matchedThemes,
                matchedMoods: item.matchedMoods,
                matchedKeywords: item.matchedKeywords,
                excludedSignals: item.matchedExcludedTerms
            },

            graphDetails: {
                sharedActors: metadata.sharedActors,
                sharedDirectors: metadata.sharedDirectors,
                sharedGenres: metadata.sharedGenres
            },

            reason:
                reasonMap.get(String(movie.tmdbId)) ||
                buildFallbackReason(item)
        };
    });

    return {
        success: true,
        query: preferences,
        extractedPreferences: structuredPreferences,
        exclusionPreferences,

        count: recommendations.length,

        weights: WEIGHTS,

        diversityConfig: DIVERSITY_CONFIG,

        explanationMode,

        recommendations
    };
};