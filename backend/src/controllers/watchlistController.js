import User from "../models/User.js";
import Movie from "../models/movie.js";
import {
    getPosterUrl,
    getBackdropUrl
} from "../utils/imageUtils.js";

// Add movie to watchlist
export const addToWatchlist = async (req, res) => {
    try {
        // Get movie ID from URL
        const { movieId } = req.params;

        // Get logged-in user ID from middleware
        const userId = req.user.userId;

        // Check whether movie exists
        const movie = await Movie.findById(movieId);

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        // Add movie ID to user's watchlist
        const user = await User.findByIdAndUpdate(
            userId,
            {
                $addToSet: {
                    watchlist: movieId
                }
            },
            {
                 returnDocument: "after"
            }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Movie added to watchlist successfully",
            watchlist: user.watchlist
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// Get user's watchlist
export const getMyWatchlist = async (req, res) => {
    try {
        // Get logged-in user's ID
        const userId = req.user.userId;

        // Find user and populate watchlist movies
        const user = await User.findById(userId)
            .populate({
                path: "watchlist",
                select: "title overview genres releaseDate rating posterPath backdropPath voteCount"
            });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // Format movie image URLs
        const formattedMovies = user.watchlist.map((movie) => ({
            ...movie.toObject(),
            posterUrl: getPosterUrl(movie.posterPath),
            backdropUrl: getBackdropUrl(movie.backdropPath)
        }));

        res.status(200).json({
            success: true,
            count: formattedMovies.length,
            watchlist: formattedMovies
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// Remove movie from watchlist
export const removeFromWatchlist = async (req, res) => {
    try {
        // Get movie ID from URL
        const { movieId } = req.params;

        // Get logged-in user ID
        const userId = req.user.userId;

        // Remove movie ID from watchlist
        const user = await User.findByIdAndUpdate(
            userId,
            {
                $pull: {
                    watchlist: movieId
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Movie removed from watchlist",
            watchlist: user.watchlist
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};