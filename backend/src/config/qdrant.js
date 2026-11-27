import { QdrantClient } from "@qdrant/js-client-rest";

const getQdrantClient = () => {
    if (!process.env.QDRANT_URL || !process.env.QDRANT_API_KEY) {
        throw new Error("Qdrant environment variables are missing");
    }

    return new QdrantClient({
        url: process.env.QDRANT_URL,
        apiKey: process.env.QDRANT_API_KEY
    });
};

export default getQdrantClient;