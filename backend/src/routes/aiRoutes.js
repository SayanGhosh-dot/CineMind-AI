import express from "express";

import {
    testGemini,
    getAIRecommendations,
    getRAGRecommendations
} from "../controllers/aiController.js";

import { chatWithAI } from "../controllers/chatController.js";

import authMiddleware from "../middleware/authMiddleware.js";

import { summarizeReviews } from "../controllers/reviewSummaryController.js";

import {
    testQdrantConnection,
    createMovieCollection,
    testEmbedding,
    addMovieEmbedding,
    semanticMovieSearch,
    indexMoviesToQdrant,
    getIndexedMovies,
    getIndexingStatus
} from "../controllers/qdrantController.js";

import {
    getHybridAIRecommendations
} from "../controllers/hybridAIController.js";

const router = express.Router();

// Gemini AI
router.post("/test", testGemini);
router.post("/recommendations", getAIRecommendations);

// Qdrant
router.get("/qdrant-test", testQdrantConnection);
router.post("/qdrant-create", createMovieCollection);
router.get("/embedding-test", testEmbedding);
router.post("/add-movie-embedding", addMovieEmbedding);
router.post("/semantic-search", semanticMovieSearch);
router.post("/index-movies", indexMoviesToQdrant);
router.get("/indexed-movies", getIndexedMovies);
router.get("/indexing-status", getIndexingStatus);

// RAG recommendations
router.post(
    "/rag-recommendations",
    authMiddleware,
    getRAGRecommendations
);

// Hybrid AI recommendations
router.post(
    "/hybrid-recommendations",
    authMiddleware,
    getHybridAIRecommendations
);

// AI review summarization
router.post(
    "/summarize-reviews/:movieId",
    authMiddleware,
    summarizeReviews
);

router.post("/chat", authMiddleware, chatWithAI);

export default router;