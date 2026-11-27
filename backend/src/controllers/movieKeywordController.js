
import { syncMovieKeywords } from "../services/movieKeyword.service.js";

export const syncKeywords = async (req, res) => {
    try {
        const result = await syncMovieKeywords();

        return res.status(200).json({
            success: true,
            message: "Movie keywords synchronization completed",
            ...result
        });

    } catch (error) {
        console.error("Keyword synchronization error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to synchronize movie keywords"
        });
    }
};
