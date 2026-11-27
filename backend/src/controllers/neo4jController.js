
import { syncMoviesToNeo4j } from "../services/neo4j.service.js";
import { syncMovieCreditsToNeo4j } from "../services/neo4jCredits.service.js";
import { getGraphRecommendations } from "../services/graphRecommendation.service.js";

// Synchronize movies and genres
export const syncMovies = async (req, res) => {
    try {
        const result = await syncMoviesToNeo4j();

        return res.status(200).json({
            success: true,
            message: "Movies synchronized with Neo4j successfully",
            data: result
        });

    } catch (error) {
        console.error("Movie sync error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Movie synchronization failed",
            error: error.message
        });
    }
};

// Synchronize actors and directors
export const syncCredits = async (req, res) => {
    try {
        const result = await syncMovieCreditsToNeo4j();

        return res.status(200).json({
            success: true,
            message: "Movie credits synchronized with Neo4j",
            data: result
        });

    } catch (error) {
        console.error("Credits sync error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Credits synchronization failed",
            error: error.message
        });
    }
};

// Get graph-based movie recommendations
export const graphRecommendations = async (req, res) => {
    try {
        const { tmdbId } = req.params;
        const limit = Number(req.query.limit) || 10;

        if (!/^\d+$/.test(tmdbId) || Number(tmdbId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "A valid TMDB movie ID is required"
            });
        }

        if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
            return res.status(400).json({
                success: false,
                message: "Limit must be between 1 and 50"
            });
        }

        const recommendations = await getGraphRecommendations(
            Number(tmdbId),
            limit
        );

        return res.status(200).json({
            success: true,
            count: recommendations.length,
            recommendations
        });

    } catch (error) {
        console.error("Graph recommendation error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to generate graph recommendations"
        });
    }
};
