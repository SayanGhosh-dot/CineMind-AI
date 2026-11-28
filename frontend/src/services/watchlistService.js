

const API_URL = `${import.meta.env.VITE_API_URL}/api/watchlist`;

// Get user's watchlist
export const getWatchlist = async (token) => {
    const response = await fetch(API_URL, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch watchlist");
    }

    return data;
};

// Add movie to watchlist
export const addToWatchlist = async (movieId, token) => {
    const response = await fetch(
        `${API_URL}/add/${movieId}`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to add movie");
    }

    return data;
};

// Remove movie from watchlist
export const removeFromWatchlist = async (movieId, token) => {
    const response = await fetch(
        `${API_URL}/remove/${movieId}`,
        {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to remove movie");
    }

    return data;
};
