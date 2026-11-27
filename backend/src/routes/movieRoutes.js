import express from "express";

import {
    getAllMovies,
    getMovieById,
    getAllGenres,
    getMovieRecommendations,
    getTrendingMovies,
    getTopRatedMovies,
    getUpcomingMovies,
    getSimilarMovies
} from "../controllers/movieController.js";

const router = express.Router();

router.get("/", getAllMovies);

router.get("/genres", getAllGenres);

// Keep this route before /:id
router.get("/recommendations", getMovieRecommendations);

router.get("/trending", getTrendingMovies);
router.get("/top-rated", getTopRatedMovies);
router.get("/upcoming", getUpcomingMovies);
router.get("/:id/similar", getSimilarMovies);

router.get("/:id", getMovieById);

export default router;