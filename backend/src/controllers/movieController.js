import Movie from "../models/movie.js";

import {
    getPosterUrl,
    getBackdropUrl
} from "../utils/imageUtils.js";

// Get movies with search, filter and pagination
export const getAllMovies = async (req, res) => {
    try {
        // Get query parameters
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

        const search = req.query.search;
        const genre = req.query.genre;
        
        const sortBy = req.query.sortBy || "createdAt";
const order = req.query.order === "asc" ? 1 : -1;
        // Create MongoDB filter
        const filter = {};

        // Search movies by title
        if (search) {
            filter.title = {
                $regex: search,
                $options: "i"
            };
        }

        // Filter movies by genre
        if (genre) {
            filter.genres = genre;
        }

        // Calculate skipped documents
        const skip = (page - 1) * limit;

        // Fetch movies
        const allowedSortFields = [
    "rating",
    "releaseDate",
    "createdAt"
];

const sortField = allowedSortFields.includes(sortBy)
    ? sortBy
    : "createdAt";

const movies = await Movie.find(filter)
    .sort({ [sortField]: order })
    .skip(skip)
    .limit(limit);

        // Count matching movies
        const totalMovies = await Movie.countDocuments(filter);

        // Generate complete image URLs
        const formattedMovies = movies.map((movie) => ({
            ...movie.toObject(),
            posterUrl: getPosterUrl(movie.posterPath),
            backdropUrl: getBackdropUrl(movie.backdropPath)
        }));

        res.status(200).json({
            success: true,
            currentPage: page,
            totalPages: Math.ceil(totalMovies / limit),
            totalMovies,
            count: formattedMovies.length,
            movies: formattedMovies
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get movie details by ID
export const getMovieById = async (req, res) => {
    try {
        // Get movie ID from URL
        const movieId = req.params.id;

        // Find movie in MongoDB
        const movie = await Movie.findById(movieId);

        // Check if movie exists
        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        // Generate complete image URLs
        const formattedMovie = {
            ...movie.toObject(),
            posterUrl: getPosterUrl(movie.posterPath),
            backdropUrl: getBackdropUrl(movie.backdropPath)
        };

        res.status(200).json({
            success: true,
            movie: formattedMovie
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get all available movie genres
export const getAllGenres = async (req, res) => {
    try {
        const genres = await Movie.distinct("genres");

        res.status(200).json({
            success: true,
            count: genres.length,
            genres
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get movie recommendations by genre
export const getMovieRecommendations = async (req, res) => {
    try {
        const genre = req.query.genre;
        const minRating = Number(req.query.minRating) || 0;

        // Check whether genre is provided
        if (!genre) {
            return res.status(400).json({
                success: false,
                message: "Please provide a genre"
            });
        }

        // Find and sort recommended movies
        const movies = await Movie.find({
            genres: genre,
            rating: { $gte: minRating }
        })
            .sort({ rating: -1 })
            .limit(10);

        // Add complete image URLs
        const recommendations = movies.map((movie) => ({
            ...movie.toObject(),
            posterUrl: getPosterUrl(movie.posterPath),
            backdropUrl: getBackdropUrl(movie.backdropPath)
        }));

        res.status(200).json({
            success: true,
            count: recommendations.length,
            genre,
            recommendations
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// Get trending movies
export const getTrendingMovies = async (req, res) => {
    try {
        const movies = await Movie.find()
            .sort({ voteCount: -1, rating: -1 })
            .limit(10);

        const formattedMovies = movies.map((movie) => ({
            ...movie.toObject(),
            posterUrl: getPosterUrl(movie.posterPath),
            backdropUrl: getBackdropUrl(movie.backdropPath)
        }));

        res.status(200).json({
            success: true,
            count: formattedMovies.length,
            movies: formattedMovies
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// Get top-rated movies
export const getTopRatedMovies = async (req, res) => {
    try {
        const movies = await Movie.find({
            voteCount: { $gte: 10 }
        })
            .sort({ rating: -1 })
            .limit(10);

        const formattedMovies = movies.map((movie) => ({
            ...movie.toObject(),
            posterUrl: getPosterUrl(movie.posterPath),
            backdropUrl: getBackdropUrl(movie.backdropPath)
        }));

        res.status(200).json({
            success: true,
            count: formattedMovies.length,
            movies: formattedMovies
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// Get upcoming movies
export const getUpcomingMovies = async (req, res) => {
    try {
        const today = new Date();

        const movies = await Movie.find({
            releaseDate: { $gte: today }
        })
            .sort({ releaseDate: 1 })
            .limit(10);

        const formattedMovies = movies.map((movie) => ({
            ...movie.toObject(),
            posterUrl: getPosterUrl(movie.posterPath),
            backdropUrl: getBackdropUrl(movie.backdropPath)
        }));

        res.status(200).json({
            success: true,
            count: formattedMovies.length,
            movies: formattedMovies
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// Get similar movies based on genres
export const getSimilarMovies = async (req, res) => {
    try {
        const movieId = req.params.id;

        // Find the selected movie
        const movie = await Movie.findById(movieId);

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        // Find movies sharing at least one genre
        const similarMovies = await Movie.find({
            _id: { $ne: movieId },
            genres: { $in: movie.genres }
        })
            .sort({ rating: -1 })
            .limit(10);

        // Add complete image URLs
        const formattedMovies = similarMovies.map((item) => ({
            ...item.toObject(),
            posterUrl: getPosterUrl(item.posterPath),
            backdropUrl: getBackdropUrl(item.backdropPath)
        }));

        res.status(200).json({
            success: true,
            count: formattedMovies.length,
            basedOn: movie.title,
            recommendations: formattedMovies
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};