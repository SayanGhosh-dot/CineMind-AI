
import "dotenv/config";
import { generateAIResponse } from "./src/services/geminiService.js";

async function testOpenRouter() {
    try {
        const response = await generateAIResponse(
            "Explain what a movie recommendation system is in two sentences."
        );

        console.log("OpenRouter connected successfully!");
        console.log("AI response:", response);

    } catch (error) {
        console.error("OpenRouter test failed:", error.message);
    }
}

testOpenRouter();
