
import axios from "axios";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

// Fetch popular movies
export const fetchPopularMovies = async (page = 1) => {
    try {
        const response = await axios.get(
            `${TMDB_BASE_URL}/movie/popular`,
            {
                params: {
                    api_key: process.env.TMDB_API_KEY,
                    language: "en-US",
                    page
                }
            }
        );

        return response.data.results;
    } catch (error) {
        console.error(
            "TMDB API Error:",
            error.response?.data || error.message
        );
        throw error;
    }
};

// Fetch all movie genres
export const fetchMovieGenres = async () => {
    try {
        const response = await axios.get(
            `${TMDB_BASE_URL}/genre/movie/list`,
            {
                params: {
                    api_key: process.env.TMDB_API_KEY,
                    language: "en-US"
                }
            }
        );

        return response.data.genres;
    } catch (error) {
        console.error(
            "TMDB Genre API Error:",
            error.response?.data || error.message
        );
        throw error;
    }
};

// Fetch movies belonging to a particular genre
export const fetchMoviesByGenre = async (genreId, page = 1) => {
    try {
        const response = await axios.get(
            `${TMDB_BASE_URL}/discover/movie`,
            {
                params: {
                    api_key: process.env.TMDB_API_KEY,
                    language: "en-US",
                    sort_by: "popularity.desc",
                    with_genres: genreId,
                    page
                }
            }
        );

        return response.data.results;
    } catch (error) {
        console.error(
            `TMDB Genre Movies API Error for genre ${genreId}:`,
            error.response?.data || error.message
        );
        throw error;
    }
};

// Fetch movie cast and crew
export const fetchMovieCredits = async (movieId) => {
    try {
        const response = await axios.get(
            `${TMDB_BASE_URL}/movie/${movieId}/credits`,
            {
                params: {
                    api_key: process.env.TMDB_API_KEY,
                    language: "en-US"
                }
            }
        );

        const { cast = [], crew = [] } = response.data;

        const actors = cast.slice(0, 20).map((actor) => ({
            tmdbId: actor.id,
            name: actor.name,
            character: actor.character || "",
            profilePath: actor.profile_path || ""
        }));

        const directors = crew
            .filter((member) => member.job === "Director")
            .map((director) => ({
                tmdbId: director.id,
                name: director.name,
                profilePath: director.profile_path || ""
            }));

        return {
            actors,
            directors
        };
    } catch (error) {
        console.error(
            `TMDB Credits API Error for movie ${movieId}:`,
            error.response?.data || error.message
        );
        throw error;
    }
};


// Fetch movie keywords from TMDB
export const fetchMovieKeywords = async (movieId) => {
    try {
        const response = await axios.get(
            `${TMDB_BASE_URL}/movie/${movieId}/keywords`,
            {
                params: {
                    api_key: process.env.TMDB_API_KEY
                }
            }
        );

        return (response.data.keywords || [])
            .map(keyword => keyword.name)
            .filter(Boolean);

    } catch (error) {
        console.error(
            `TMDB Keywords API Error for movie ${movieId}:`,
            error.response?.data || error.message
        );

        throw error;
    }
};
