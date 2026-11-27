import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
    createReview, getMovieReviews, updateMyReview, deleteMyReview
} from "../controllers/reviewController.js";

const router = express.Router();

router.post("/:movieId", authMiddleware, createReview);
router.get("/:movieId", getMovieReviews);
router.patch("/:reviewId", authMiddleware, updateMyReview);
router.delete("/:reviewId", authMiddleware, deleteMyReview);

export default router;