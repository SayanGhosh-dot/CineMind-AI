import { generateAIResponse } from "../services/geminiService.js";
import { generateQueryEmbedding } from "../services/embeddingService.js";
import { searchSimilarMovies } from "../services/qdrantService.js";
import Movie from "../models/movie.js";
import { getPosterUrl } from "../utils/imageUtils.js";
import User from "../models/User.js";
import Review from "../models/Review.js";

export const testGemini = async (req, res) => {
    try {
        const { prompt } = req.body;

        // Check whether prompt is provided
        if (!prompt || !prompt.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a prompt"
            });
        }

        // Send prompt to Gemini
        const answer = await generateAIResponse(prompt);

        res.status(200).json({
            success: true,
            answer
        });

    } catch (error) {
        console.error("Gemini Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to generate AI response"
        });
    }
};

export const getAIRecommendations = async (req, res) => {
    try {
        const { preferences } = req.body;

        if (!preferences || !preferences.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide your movie preferences"
            });
        }

        // Fetch movies from MongoDB
        const movies = await Movie.find()
            .select("_id title overview genres rating releaseDate posterPath")
            .limit(100)
            .lean();

        if (movies.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No movies found in database"
            });
        }

        // Prepare movie information for Gemini
        const movieData = movies.map((movie) => ({
            id: movie._id.toString(),
            title: movie.title,
            overview: movie.overview,
            genres: movie.genres,
            rating: movie.rating
        }));

        const prompt = `
You are CineMind AI, a movie recommendation assistant.

User preferences:
${preferences}

Available movies from our database:
${JSON.stringify(movieData)}

Instructions:
1. Recommend up to 5 movies from the available list.
2. Only recommend movies whose IDs exist in the available list.
3. Do not invent movie titles or IDs.
4. Explain why each movie matches the user's preferences.
5. Return only valid JSON in this format:

{
  "recommendations": [
    {
      "movieId": "existing movie ID",
      "reason": "Reason for recommendation"
    }
  ]
}
`;

      const aiText = await generateAIResponse(prompt, true);

        // Extract JSON from Gemini response
        const cleanedText = aiText
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();

        const parsedResponse = JSON.parse(cleanedText);

        const movieMap = new Map(
            movies.map((movie) => [
                movie._id.toString(),
                movie
            ])
        );

        // Match AI recommendations with actual database movies
        const recommendations = parsedResponse.recommendations
            .filter((item) =>
                item &&
                typeof item.movieId === "string" &&
                typeof item.reason === "string" &&
                movieMap.has(item.movieId)
            )
            .slice(0, 5)
            .map((item) => {
                const movie = movieMap.get(item.movieId);

                return {
                    movieId: movie._id,
                    title: movie.title,
                    overview: movie.overview,
                    genres: movie.genres,
                    rating: movie.rating,
                    posterUrl: getPosterUrl(movie.posterPath),
                    reason: item.reason
                };
            });

        res.status(200).json({
            success: true,
            count: recommendations.length,
            recommendations
        });

    } catch (error) {
        console.error("AI Recommendation Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to generate recommendations"
        });
    }
};

export const getRAGRecommendations = async (req, res) => {
    try {
// 1. Get user preferences
const { preferences } = req.body;

// 2. Validate user input
if (!preferences || !preferences.trim()) {
    return res.status(400).json({
        success: false,
        message: "Movie preferences are required"
    });
}
// Get the logged-in user's watchlist
const user = await User.findById(req.user.userId)
    .populate("watchlist", "tmdbId title genres overview rating")
    .lean();

// Get the user's previous reviews
const userReviews = await Review.find({
    user: req.user.userId
})
.populate("movie", "title genres overview rating")
.sort({ createdAt: -1 })
.limit(20)
.lean();

// Extract genres from watchlist
const watchlistGenres = user.watchlist.flatMap((movie) => {
    return movie.genres || [];
});

// Extract genres and ratings from reviews
const reviewPreferences = userReviews
    .filter((review) => review.movie)
    .map((review) => ({
        title: review.movie.title,
        genres: review.movie.genres,
        userRating: review.rating,
        comment: review.comment
    }));

    // Find genres from highly rated movies
const likedGenres = userReviews
    .filter((review) => review.movie && review.rating >= 8)
    .flatMap((review) => review.movie.genres || []);

// Find genres from poorly rated movies
const dislikedGenres = userReviews
    .filter((review) => review.movie && review.rating <= 4)
    .flatMap((review) => review.movie.genres || []);

// Remove duplicate genres
const uniqueLikedGenres = [...new Set(likedGenres)];
const uniqueDislikedGenres = [...new Set(dislikedGenres)];
// Build user's preference profile
const userProfile = {
    watchlistMovies: user.watchlist.map((movie) => movie.title),

    preferredGenres: [...new Set(watchlistGenres)],

    likedGenres: uniqueLikedGenres,

    dislikedGenres: uniqueDislikedGenres,

    reviewHistory: reviewPreferences
};
// console.log("USER PROFILE:", JSON.stringify(userProfile, null, 2));

// console.log("WATCHLIST IDS:", [...watchlistIds]);

// console.log("RETRIEVED MOVIES:", movieContext.length);
// 3. Convert preferences into an embedding
const queryEmbedding = await generateQueryEmbedding(preferences);

// 4. Search for similar movies in Qdrant
const similarMovies = await searchSimilarMovies(queryEmbedding);

// 5. Check whether any movies were found
if (!similarMovies.length) {
    return res.status(404).json({
        success: false,
        message: "No relevant movies found"
    });
}
// 6. Extract MongoDB movie IDs from Qdrant results
const movieIds = similarMovies.map((movie) => movie.id);

// 7. Find matching movies in MongoDB
const movies = await Movie.find({
    tmdbId: { $in: movieIds }
}).lean();

// 8. Check whether movies exist in MongoDB
if (!movies.length) {
    return res.status(404).json({
        success: false,
        message: "Movies not found in MongoDB"
    });
}
// 9. Prepare movie information for Gemini
const movieContext = movies.map((movie, index) => {
    return {
        number: index + 1,
        movieId: movie.tmdbId,
        title: movie.title,
        overview: movie.overview,
        genres: movie.genres,
        rating: movie.rating,
        releaseDate: movie.releaseDate
    };
});
const prompt = `
You are CineMind AI, an intelligent personalized movie recommendation assistant.

USER'S CURRENT REQUEST:
${preferences}

USER'S PERSONAL PROFILE:
${JSON.stringify(userProfile, null, 2)}

AVAILABLE MOVIES:
${JSON.stringify(movieContext, null, 2)}

TASK:
1. Understand the user's current request.
2. Give importance to the user's liked genres.
3. Avoid movies belonging to the user's disliked genres when possible.
4. Consider the user's previous ratings and review comments.
5. Do not recommend movies already in the user's watchlist.
6. Recommend only movies from the available movie list.
7. Recommend the 3 most relevant movies.
8. Explain why each movie matches the user's preferences.

IMPORTANT:
- Do not invent movie titles or IDs.
- Do not recommend movies outside the available list.
- Return valid JSON only.

Return this format:

{
    "recommendations": [
        {
            "movieId": 101,
            "reason": "Explain why this movie matches the user's preferences."
        }
    ]
}`;
const aiResponse = await generateAIResponse(prompt, true);
// 1. Convert Gemini's JSON text into a JavaScript object
const aiResult = JSON.parse(aiResponse);

// 2. Create a map of movies retrieved from MongoDB
const movieMap = new Map(
    movies.map((movie) => [
        String(movie.tmdbId),
        movie
    ])
);
// Get movie IDs from the user's watchlist
const watchlistIds = new Set(
    user.watchlist.map((movie) => String(movie.tmdbId))
);
// 3. Validate Gemini's recommendations
const recommendations = (aiResult.recommendations || [])
 .filter((item) => {
    const movieId = String(item?.movieId);

    return (
        item &&
        movieMap.has(movieId) &&
        !watchlistIds.has(movieId)
    );
})
 .slice(0, 5)
    .map((item) => {
        const movie = movieMap.get(String(item.movieId));

        return {
            id: movie._id,
            tmdbId: movie.tmdbId,
            title: movie.title,
            overview: movie.overview,
            genres: movie.genres,
            rating: movie.rating,
            releaseDate: movie.releaseDate,
            posterUrl: getPosterUrl(movie.posterPath),
            reason: item.reason
        };
    });
    return res.status(200).json({
    success: true,
    query: preferences,
    count: recommendations.length,
    recommendations
});
    } 
    catch (error) {
        console.error("RAG Recommendation Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to generate recommendations"
        });
    }
};