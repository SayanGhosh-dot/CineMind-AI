
import { GoogleGenAI } from "@google/genai";

// Create Gemini client
const getGeminiClient = () => {
    return new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        apiVersion: "v1beta"
    });
};

// Convert text into a numerical vector
export const generateEmbedding = async (text) => {

    if (!text || !text.trim()) {
        throw new Error("Text is required to generate an embedding");
    }

    const ai = getGeminiClient();

    const response = await ai.models.embedContent({
        model: "gemini-embedding-001",
        contents: text,
        config: {
            outputDimensionality: 768,
            taskType: "RETRIEVAL_DOCUMENT"
        }
    });

    return response.embeddings[0].values;
};


export const generateQueryEmbedding = async (text) => {
    if (!text || !text.trim()) {
        throw new Error("Search query is required");
    }

    const ai = getGeminiClient();

    const response = await ai.models.embedContent({
        model: "gemini-embedding-001",
        contents: text,
        config: {
            outputDimensionality: 768,
            taskType: "RETRIEVAL_QUERY"
        }
    });

    return response.embeddings[0].values;
};
