
import getQdrantClient from "../config/qdrant.js";

const COLLECTION_NAME = "movie_embeddings";
const VECTOR_SIZE = 768;

// Store or update a movie embedding in Qdrant
export const storeMovieEmbedding = async (movie) => {
    const qdrant = getQdrantClient();

    if (!Number.isInteger(movie.id) || movie.id <= 0) {
        throw new Error("Movie ID must be a positive integer");
    }

    if (
        !Array.isArray(movie.embedding) ||
        movie.embedding.length !== VECTOR_SIZE
    ) {
        throw new Error(
            `Embedding must contain exactly ${VECTOR_SIZE} values`
        );
    }

    await qdrant.upsert(COLLECTION_NAME, {
        wait: true,
        points: [
            {
                id: movie.id,
                vector: movie.embedding,
                payload: {
                    tmdbId: movie.id,
                    title: movie.title,
                    overview: movie.overview,
                    genres: movie.genres || [],
                    keywords: movie.keywords || []
                }
            }
        ]
    });

    return true;
};

// Search similar movies using vector similarity
export const searchSimilarMovies = async (queryEmbedding, limit = 5) => {
    const qdrant = getQdrantClient();

    if (
        !Array.isArray(queryEmbedding) ||
        queryEmbedding.length !== VECTOR_SIZE
    ) {
        throw new Error(
            `Query embedding must contain exactly ${VECTOR_SIZE} values`
        );
    }

    const response = await qdrant.query(COLLECTION_NAME, {
        query: queryEmbedding,
        limit,
        with_payload: true
    });

    return response.points.map(result => ({
        id: result.id,
        tmdbId: result.payload.tmdbId,
        score: result.score,
        title: result.payload.title,
        overview: result.payload.overview,
        genres: result.payload.genres || [],
        keywords: result.payload.keywords || []
    }));
};
