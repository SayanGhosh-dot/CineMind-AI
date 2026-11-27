import Review from "../models/Review.js";
import Movie from "../models/Movie.js";

// Create a movie review
export const createReview = async (req, res) => {
    try {
        // Get movie ID from URL
        const { movieId } = req.params;

        // Get rating and comment from request body
        const { rating, comment } = req.body;

        // Get logged-in user ID
        const userId = req.user.userId;

        // Validate rating
        if (
            rating === undefined ||
            !Number.isInteger(Number(rating)) ||
            Number(rating) < 1 ||
            Number(rating) > 10
        ) {
            return res.status(400).json({
                success: false,
                message: "Rating must be an integer between 1 and 10"
            });
        }

        // Validate comment
        if (!comment || !comment.trim()) {
            return res.status(400).json({
                success: false,
                message: "Review comment is required"
            });
        }

        // Check whether movie exists
        const movie = await Movie.findById(movieId);

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        // Create review
        const review = await Review.create({
            user: userId,
            movie: movieId,
            rating: Number(rating),
            comment: comment.trim()
        });

        res.status(201).json({
            success: true,
            message: "Review added successfully",
            review
        });

    } catch (error) {

        // Handle duplicate review
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already reviewed this movie"
            });
        }

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get all reviews for a movie
export const getMovieReviews = async (req, res) => {
    try {
        // Get movie ID from URL
        const { movieId } = req.params;

        // Check whether movie exists
        const movie = await Movie.findById(movieId);

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        // Find all reviews for this movie
        const reviews = await Review.find({
            movie: movieId
        })
            .populate("user", "name")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: reviews.length,
            reviews
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


export const updateMyReview = async (req, res) => {
    try {
        const { reviewId } = req.params;
        const { rating, comment } = req.body;
        const userId = req.user.userId;

        // Check whether at least one field is provided
        if (rating === undefined && comment === undefined) {
            return res.status(400).json({
                success: false,
                message: "Please provide rating or comment"
            });
        }

        // Validate rating if provided
        if (rating !== undefined) {
            if (
                !Number.isInteger(Number(rating)) ||
                Number(rating) < 1 ||
                Number(rating) > 10
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Rating must be an integer between 1 and 10"
                });
            }
        }

        // Validate comment if provided
        if (comment !== undefined) {
            if (
                typeof comment !== "string" ||
                !comment.trim() ||
                comment.trim().length > 1000
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Comment must contain 1 to 1000 characters"
                });
            }
        }

        // Prepare fields to update
        const updateFields = {};

        if (rating !== undefined) {
            updateFields.rating = Number(rating);
        }

        if (comment !== undefined) {
            updateFields.comment = comment.trim();
        }

        // Update only the review belonging to this user
        const updatedReview = await Review.findOneAndUpdate(
            {
                _id: reviewId,
                user: userId
            },
            {
                $set: updateFields
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!updatedReview) {
            return res.status(404).json({
                success: false,
                message: "Review not found or you are not authorized to update it"
            });
        }

        res.status(200).json({
            success: true,
            message: "Review updated successfully",
            review: updatedReview
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


export const deleteMyReview = async (req, res) => {
    try {
        const { reviewId } = req.params;
        const userId = req.user.userId;

        // Find and delete only the logged-in user's review
        const deletedReview = await Review.findOneAndDelete({
            _id: reviewId,
            user: userId
        });

        if (!deletedReview) {
            return res.status(404).json({
                success: false,
                message: "Review not found or you are not authorized to delete it"
            });
        }

        res.status(200).json({
            success: true,
            message: "Review deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};



