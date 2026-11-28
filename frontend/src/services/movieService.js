
const API_URL = `${import.meta.env.VITE_API_URL}/api/movies`;

export const getMovies = async () => {
    const response = await fetch(
        `${API_URL}?page=1&limit=30&sortBy=rating&order=desc`
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch movies");
    }

    return data.movies || [];
};

export const getMovieById = async (movieId) => {
    const response = await fetch(`${API_URL}/${movieId}`);

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch movie details");
    }

    return data.movie;
};
