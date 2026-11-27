import { getHybridRecommendations } from "../services/hybridRecommendation.service.js";

export const getHybridAIRecommendations = async (req, res) => {
    try {
        const { preferences } = req.body;

        // Validate user preferences
        if (
            typeof preferences !== "string" ||
            !preferences.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide your movie preferences."
            });
        }

        // Generate hybrid recommendations
        const result = await getHybridRecommendations(
            req.user.userId,
            preferences.trim()
        );

        return res.status(200).json(result);

    } catch (error) {
        console.error(
            "Hybrid recommendation error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to generate hybrid recommendations."
        });
    }
};