
const API_URL = `${import.meta.env.VITE_API_URL}/api/reviews`;

// Get all reviews for a particular movie
export const getMovieReviews = async (movieId) => {
    const response = await fetch(`${API_URL}/${movieId}`);

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch reviews");
    }

    return data;
};

// Submit a new review
export const createReview = async (movieId, reviewData, token) => {
    const response = await fetch(`${API_URL}/${movieId}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(reviewData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to submit review");
    }

    return data;
};

// Update your review
export const updateReview = async (reviewId, reviewData, token) => {
    const response = await fetch(`${API_URL}/${reviewId}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(reviewData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to update review");
    }

    return data;
};

// Delete your review
export const deleteReview = async (reviewId, token) => {
    const response = await fetch(`${API_URL}/${reviewId}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to delete review");
    }

    return data;
};

// Summarize reviews using AI
export const summarizeReviews = async (movieId, token) => {
    const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/ai/summarize-reviews/${movieId}`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to summarize reviews");
    }

    return data;
};
