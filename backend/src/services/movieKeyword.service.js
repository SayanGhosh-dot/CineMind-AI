
import Movie from "../models/movie.js";
import { fetchMovieKeywords } from "./tmdbService.js";

export const syncMovieKeywords = async () => {
    const movies = await Movie.find({
        $or: [
            { keywords: { $exists: false } },
            { keywords: { $size: 0 } }
        ]
    }).select("tmdbId title");

    let updated = 0;
    let failed = 0;

    for (const movie of movies) {
        try {
            const keywords = await fetchMovieKeywords(movie.tmdbId);

            await Movie.updateOne(
                { _id: movie._id },
                { $set: { keywords } }
            );

            updated++;

            // Small delay to avoid sending requests too quickly
            await new Promise(resolve => setTimeout(resolve, 250));

        } catch (error) {
            failed++;
            console.error(
                `Failed to sync keywords for ${movie.title}:`,
                error.message
            );
        }
    }

    return {
        total: movies.length,
        updated,
        failed
    };
};
