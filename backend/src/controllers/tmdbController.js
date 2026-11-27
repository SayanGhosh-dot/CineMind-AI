
import Movie from "../models/movie.js";

import {
    fetchPopularMovies,
    fetchMovieGenres,
    fetchMoviesByGenre
} from "../services/tmdbService.js";

// Convert TMDB movie data into our MongoDB format
const prepareMovieData = (movie, genreMap) => {
    const movieGenres = (movie.genre_ids || [])
        .map(id => genreMap.get(id))
        .filter(Boolean);

    return {
        tmdbId: movie.id,
        title: movie.title,
        overview: movie.overview || "",
        genres: movieGenres,
        releaseDate: movie.release_date || null,
        posterPath: movie.poster_path || "",
        backdropPath: movie.backdrop_path || "",
        rating: movie.vote_average,
        voteCount: movie.vote_count
    };
};

// Save or update movies in MongoDB
const saveMoviesToDatabase = async (movies, genreMap) => {
    if (!movies.length) return 0;

    const operations = movies.map(movie => ({
        updateOne: {
            filter: { tmdbId: movie.id },
            update: {
                $set: prepareMovieData(movie, genreMap)
            },
            upsert: true
        }
    }));

    const result = await Movie.bulkWrite(operations);

    return result.upsertedCount + result.modifiedCount;
};

// Import popular movies from TMDB
export const importPopularMovies = async (req, res) => {
    try {
        const [movies, genres] = await Promise.all([
            fetchPopularMovies(),
            fetchMovieGenres()
        ]);

        const genreMap = new Map(
            genres.map(genre => [genre.id, genre.name])
        );

        const savedCount = await saveMoviesToDatabase(
            movies,
            genreMap
        );

        return res.status(200).json({
            success: true,
            message: "Popular movies imported successfully",
            fetched: movies.length,
            savedOrUpdated: savedCount
        });

    } catch (error) {
        console.error("Popular movie import error:", error.message);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Import movies by genre
export const importMoviesByGenre = async (req, res) => {
    try {
        const { genreId, pages = 5 } = req.body;

        const parsedGenreId = Number(genreId);
        const parsedPages = Number(pages);

        // Validate genre ID
        if (!Number.isSafeInteger(parsedGenreId) || parsedGenreId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid TMDB genre ID."
            });
        }

        // Limit the number of pages per request
        if (
            !Number.isSafeInteger(parsedPages) ||
            parsedPages < 1 ||
            parsedPages > 5
        ) {
            return res.status(400).json({
                success: false,
                message: "Pages must be between 1 and 5."
            });
        }

        // Fetch available genres
        const genres = await fetchMovieGenres();

        const selectedGenre = genres.find(
            genre => genre.id === parsedGenreId
        );

        if (!selectedGenre) {
            return res.status(404).json({
                success: false,
                message: "Genre not found in TMDB."
            });
        }

        const genreMap = new Map(
            genres.map(genre => [genre.id, genre.name])
        );

        let allMovies = [];

        // Fetch pages sequentially
        for (let page = 1; page <= parsedPages; page++) {
            const movies = await fetchMoviesByGenre(
                parsedGenreId,
                page
            );

            allMovies.push(...movies);
        }

        // Remove duplicate TMDB IDs from fetched results
        const uniqueMovies = [
            ...new Map(
                allMovies.map(movie => [movie.id, movie])
            ).values()
        ];

        // Save movies into MongoDB
        const savedCount = await saveMoviesToDatabase(
            uniqueMovies,
            genreMap
        );

        return res.status(200).json({
            success: true,
            message: `${selectedGenre.name} movies imported successfully`,
            genre: selectedGenre.name,
            pagesImported: parsedPages,
            fetched: uniqueMovies.length,
            savedOrUpdated: savedCount
        });

    } catch (error) {
        console.error("Genre movie import error:", error.message);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
