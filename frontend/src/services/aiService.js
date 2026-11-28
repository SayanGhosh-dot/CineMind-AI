
const API_URL = `${import.meta.env.VITE_API_URL}/api/ai`;

export const getRAGRecommendations = async (preferences, token) => {
    try {
        const response = await fetch(
            `${API_URL}/rag-recommendations`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ preferences })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Failed to get recommendations"
            );
        }

        return data;

    } catch (error) {
        console.error("AI Recommendation Error:", error.message);
        throw error;
    }
};

export const getHybridRecommendations = async (preferences, token) => {
    const response = await fetch(
        `${API_URL}/hybrid-recommendations`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ preferences })
        }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message ||
            data.error?.message ||
            "Failed to get hybrid recommendations"
        );
    }

    return data;
};
