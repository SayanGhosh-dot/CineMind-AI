
import express from "express";

import {
    syncMovies,
    syncCredits,
    graphRecommendations
} from "../controllers/neo4jController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Synchronize movies and genres
router.post("/sync-movies", authMiddleware, syncMovies);

// Synchronize actors and directors
router.post("/sync-credits", authMiddleware, syncCredits);

// Get graph-based recommendations
router.get(
    "/recommendations/:tmdbId",
    authMiddleware,
    graphRecommendations
);

export default router;
