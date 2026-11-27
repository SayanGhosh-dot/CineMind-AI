import express from "express";
import {
    addToWatchlist,
    getMyWatchlist,
      removeFromWatchlist
} from "../controllers/watchlistController.js";

import authMiddleware from "../middleware/authMiddleware.js";



const router = express.Router();

router.post("/add/:movieId", authMiddleware, addToWatchlist);
router.get("/", authMiddleware, getMyWatchlist);
router.delete("/remove/:movieId", authMiddleware, removeFromWatchlist);

export default router;