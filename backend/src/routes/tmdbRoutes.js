import express from "express";
import { importPopularMovies } from "../controllers/tmdbController.js";
import { importMoviesByGenre } from "../controllers/tmdbController.js";
import { syncKeywords } from "../controllers/movieKeywordController.js";
const router = express.Router();

// Import popular movies
router.post("/import", importPopularMovies);
router.post("/import-by-genre", importMoviesByGenre);
router.post("/sync-keywords", syncKeywords);
export default router;