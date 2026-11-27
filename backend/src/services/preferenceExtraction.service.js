
import {
    generateAIResponse,
    isGeminiQuotaError
} from "./geminiService.js";

// Clean and remove duplicate values from arrays.
const cleanStringArray = (value) => {
    if (!Array.isArray(value)) {
        return [];
    }

    return [
        ...new Set(
            value
                .filter((item) => typeof item === "string")
                .map((item) => item.trim().toLowerCase())
                .filter(Boolean)
        )
    ];
};

// Safely parse Gemini JSON response.
const parseAIResponse = (response) => {
    if (typeof response !== "string") {
        throw new Error("Gemini returned an invalid response");
    }

    const cleaned = response
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch (error) {
        console.error("Gemini preference JSON parsing failed:", cleaned);
        throw new Error("Failed to parse movie preferences from Gemini");
    }
};

// Known movie preference categories for fallback extraction.
const PREFERENCE_TERMS = {
    genres: [
        "science fiction",
        "sci-fi",
        "documentary",
        "animation",
        "adventure",
        "comedy",
        "action",
        "horror",
        "romance",
        "thriller",
        "drama",
        "fantasy",
        "mystery",
        "crime",
        "family",
        "musical",
        "western",
        "history",
        "war",
        "biography"
    ],

    themes: [
        "friendship",
        "family",
        "revenge",
        "survival",
        "betrayal",
        "love",
        "bullying",
        "coming of age",
        "redemption",
        "justice",
        "forgiveness",
        "loyalty",
        "sacrifice",
        "hope"
    ],

    moods: [
        "lighthearted",
        "feel-good",
        "feel good",
        "funny",
        "emotional",
        "dark",
        "suspenseful",
        "inspiring",
        "uplifting",
        "heartwarming",
        "scary",
        "romantic",
        "exciting",
        "sad"
    ],

    keywords: [
        "time travel",
        "space exploration",
        "superheroes",
        "artificial intelligence",
        "robot",
        "robots",
        "aliens",
        "magic",
        "detective",
        "heist",
        "parallel universe",
        "zombies",
        "vampires"
    ]
};

// Content restrictions.
const CONTENT_RESTRICTIONS = [
    "violence",
    "violent",
    "gore",
    "bloodshed",
    "blood",
    "guns",
    "nudity",
    "drug abuse",
    "drugs",
    "sexual content",
    "graphic scenes"
];

// Check whether a term exists as a complete phrase.
const containsTerm = (text, term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    return new RegExp(
        `(^|[^a-z0-9])${escaped}($|[^a-z0-9])`,
        "i"
    ).test(text);
};

// Find matching terms from a list.
const findTerms = (text, terms) => {
    return terms.filter((term) => containsTerm(text, term));
};

// Rule-based fallback when Gemini quota is exhausted.
const extractPreferencesWithoutAI = (userInput) => {
    const text = userInput.toLowerCase();

    const result = {
        genres: findTerms(text, PREFERENCE_TERMS.genres),
        themes: findTerms(text, PREFERENCE_TERMS.themes),
        moods: findTerms(text, PREFERENCE_TERMS.moods),
        keywords: findTerms(text, PREFERENCE_TERMS.keywords),
        excludeGenres: [],
        excludeKeywords: [],
        excludeThemes: []
    };

    // Find clauses containing explicit negative preferences.
    const exclusionClauses = text.match(
        /(?:without|avoid|avoiding|excluding|exclude|don't want|do not want|not interested in|no)\s+[^.!?;]*/gi
    ) || [];

    const excludedText = exclusionClauses.join(" ");

    if (excludedText) {
        result.excludeGenres = findTerms(
            excludedText,
            PREFERENCE_TERMS.genres
        );

        result.excludeThemes = findTerms(
            excludedText,
            PREFERENCE_TERMS.themes
        );

        result.excludeKeywords = findTerms(
            excludedText,
            CONTENT_RESTRICTIONS
        );
    }

    // Remove excluded terms from positive preferences.
    result.genres = result.genres.filter(
        (term) => !result.excludeGenres.includes(term)
    );

    result.themes = result.themes.filter(
        (term) => !result.excludeThemes.includes(term)
    );

    result.keywords = result.keywords.filter(
        (term) => !result.excludeKeywords.includes(term)
    );

    // Normalize a few common variations.
    result.genres = result.genres.map((term) =>
        term === "sci-fi" ? "science fiction" : term
    );

    result.moods = result.moods.map((term) =>
        term === "feel good" ? "feel-good" : term
    );

    Object.keys(result).forEach((key) => {
        result[key] = cleanStringArray(result[key]);
    });

    return result;
};

// Extract structured movie preferences.
export const extractMoviePreferences = async (userInput) => {
    if (
        typeof userInput !== "string" ||
        !userInput.trim()
    ) {
        throw new Error("Valid movie preferences are required");
    }

    const prompt = `
You are an expert movie preference analysis assistant for CineMind AI.

Analyze the user's request and extract structured movie preferences.

USER REQUEST:
${JSON.stringify(userInput.trim())}

Extract these seven fields:

1. genres:
   Movie genres the user wants.
   Examples: comedy, action, horror, romance, thriller, drama, animation.

2. themes:
   Story themes the user wants.
   Examples: friendship, revenge, family, survival, love, betrayal.

3. moods:
   Desired emotional experience.
   Examples: lighthearted, funny, emotional, dark, suspenseful, feel-good.

4. keywords:
   Important story elements and concepts the user wants.
   Examples: time travel, space exploration, superheroes, artificial intelligence.

5. excludeGenres:
   Movie genres the user explicitly does not want.

6. excludeKeywords:
   Specific content or subjects the user wants to avoid.
   Examples: violence, gore, bloodshed, guns, nudity, drug abuse.

7. excludeThemes:
   Story themes the user explicitly does not want.

IMPORTANT CLASSIFICATION RULES:

- Horror is a GENRE. If the user says "without horror", put "horror" in excludeGenres.
- Violence is CONTENT, not a movie genre. Put it in excludeKeywords.
- Gore, bloodshed, guns and nudity are content restrictions.
- Friendship, revenge and family are themes.
- Funny, lighthearted and feel-good are moods.
- Do not put the same term in multiple fields unless clearly necessary.
- Do not invent preferences.
- Do not infer exclusions from preferences.
- Return concise English values.
- Return empty arrays when a field is not specified.
- Return valid JSON only.

Return exactly this structure:

{
    "genres": [],
    "themes": [],
    "moods": [],
    "keywords": [],
    "excludeGenres": [],
    "excludeKeywords": [],
    "excludeThemes": []
}
`;

    try {
        const response = await generateAIResponse(prompt, true);

        const parsed = parseAIResponse(response);

        return {
            genres: cleanStringArray(parsed.genres),
            themes: cleanStringArray(parsed.themes),
            moods: cleanStringArray(parsed.moods),
            keywords: cleanStringArray(parsed.keywords),
            excludeGenres: cleanStringArray(parsed.excludeGenres),
            excludeKeywords: cleanStringArray(parsed.excludeKeywords),
            excludeThemes: cleanStringArray(parsed.excludeThemes)
        };

    } catch (error) {
        // Use fallback only when Gemini quota is exhausted.
        if (isGeminiQuotaError(error)) {
            console.warn(
                "Gemini quota exhausted. Using rule-based preference extraction."
            );

            return extractPreferencesWithoutAI(userInput);
        }

        // Do not silently hide unrelated errors.
        throw error;
    }
};
