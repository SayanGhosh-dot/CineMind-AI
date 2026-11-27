
import getQdrantClient from "../config/qdrant.js";

import {
    generateEmbedding,
    generateQueryEmbedding
} from "../services/embeddingService.js";

import {
    searchSimilarMovies,
    storeMovieEmbedding
} from "../services/qdrantService.js";

import Movie from "../models/movie.js";

const EMBEDDING_VERSION = "keywords-v2";

// Prepare movie text for embedding
const prepareMovieText = (movie) => {
    return `
        Title: ${movie.title}

        Overview: ${movie.overview}

        Genres: ${(movie.genres || []).join(", ")}

        Keywords: ${(movie.keywords || []).join(", ")}
    `;
};

export const testQdrantConnection = async (req, res) => {
    try {
        const qdrant = getQdrantClient();
        const result = await qdrant.getCollections();

        return res.status(200).json({
            success: true,
            message: "Qdrant connected successfully",
            collections: result.collections
        });

    } catch (error) {
        console.error("Qdrant Connection Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Qdrant connection failed"
        });
    }
};

export const createMovieCollection = async (req, res) => {
    try {
        const qdrant = getQdrantClient();
        const collectionName = "movie_embeddings";

        const result = await qdrant.getCollections();

        const collectionExists = result.collections.some(
            collection => collection.name === collectionName
        );

        if (collectionExists) {
            return res.status(200).json({
                success: true,
                message: "Movie collection already exists"
            });
        }

        await qdrant.createCollection(collectionName, {
            vectors: {
                size: 768,
                distance: "Cosine"
            }
        });

        return res.status(201).json({
            success: true,
            message: "Movie collection created successfully",
            collectionName
        });

    } catch (error) {
        console.error("Qdrant Collection Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to create movie collection"
        });
    }
};

export const testEmbedding = async (req, res) => {
    try {
        const sampleText =
            "A scientist travels through space to save humanity.";

        const embedding = await generateEmbedding(sampleText);

        return res.status(200).json({
            success: true,
            message: "Embedding generated successfully",
            dimensions: embedding.length,
            sampleValues: embedding.slice(0, 5)
        });

    } catch (error) {
        console.error("Embedding Error:", error.message);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const addMovieEmbedding = async (req, res) => {
    try {
        const {
            id,
            title,
            overview,
            genres,
            keywords
        } = req.body;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0 ||
            !title || !overview) {
            return res.status(400).json({
                success: false,
                message: "Valid movie ID, title and overview are required"
            });
        }

        const movie = {
            id: Number(id),
            title,
            overview,
            genres: Array.isArray(genres) ? genres : [],
            keywords: Array.isArray(keywords) ? keywords : []
        };

        const embedding = await generateEmbedding(
            prepareMovieText(movie)
        );

        await storeMovieEmbedding({
            ...movie,
            embedding
        });

        return res.status(201).json({
            success: true,
            message: "Movie embedding stored successfully",
            movieId: movie.id,
            dimensions: embedding.length
        });

    } catch (error) {
        console.error("Add Movie Embedding Error:", error.message);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const semanticMovieSearch = async (req, res) => {
    try {
        const { query } = req.body;

        if (typeof query !== "string" || !query.trim()) {
            return res.status(400).json({
                success: false,
                message: "Search query is required"
            });
        }

        const queryEmbedding = await generateQueryEmbedding(query.trim());

        const results = await searchSimilarMovies(queryEmbedding);

        const movieIds = results.map(movie => movie.tmdbId);

        const movies = await Movie.find({
            tmdbId: { $in: movieIds }
        }).lean();

        const movieMap = new Map(
            movies.map(movie => [movie.tmdbId, movie])
        );

        const recommendations = results
            .map(result => {
                const movie = movieMap.get(result.tmdbId);

                if (!movie) return null;

                return {
                    ...movie,
                    similarityScore: result.score
                };
            })
            .filter(Boolean);

        return res.status(200).json({
            success: true,
            count: recommendations.length,
            movies: recommendations
        });

    } catch (error) {
        console.error("Semantic Search Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to search movies",
            error: error.message
        });
    }
};

// Index or re-index movies in batches
export const indexMoviesToQdrant = async (req, res) => {
    try {
        const batchSize = Math.min(
            Math.max(parseInt(req.query.batchSize) || 20, 1),
            50
        );

        // Find movies that do not have the latest embedding version
        const filter = {
            overview: {
                $exists: true,
                $nin: ["", null]
            },
            embeddingVersion: {
                $ne: EMBEDDING_VERSION
            }
        };

        const pendingCount = await Movie.countDocuments(filter);

        const movies = await Movie.find(filter)
            .sort({ tmdbId: 1 })
            .limit(batchSize)
            .lean();

        let successCount = 0;
        let failedCount = 0;

        for (const movie of movies) {
            try {
                if (!movie.overview?.trim()) {
                    failedCount++;
                    continue;
                }

                const movieText = prepareMovieText(movie);

                const embedding = await generateEmbedding(movieText);

                // Same TMDB ID updates the existing Qdrant point
                await storeMovieEmbedding({
                    id: movie.tmdbId,
                    title: movie.title,
                    overview: movie.overview,
                    genres: movie.genres || [],
                    keywords: movie.keywords || [],
                    embedding
                });

                await Movie.updateOne(
                    { _id: movie._id },
                    {
                        $set: {
                            isIndexed: true,
                            indexedAt: new Date(),
                            embeddingVersion: EMBEDDING_VERSION
                        }
                    }
                );

                successCount++;

            } catch (error) {
                console.error(
                    `Failed to index ${movie.title}:`,
                    error.message
                );

                failedCount++;
            }
        }

        const remainingCount = await Movie.countDocuments(filter);

        return res.status(200).json({
            success: true,
            message: remainingCount === 0
                ? "All movies are indexed with the latest embedding version"
                : "Indexing batch completed. Run the endpoint again for the next batch.",
            embeddingVersion: EMBEDDING_VERSION,
            totalPendingBefore: pendingCount,
            totalProcessed: movies.length,
            successCount,
            failedCount,
            remainingCount
        });

    } catch (error) {
        console.error("Movie Indexing Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to index movies",
            error: error.message
        });
    }
};

export const getIndexedMovies = async (req, res) => {
    try {
        const qdrant = getQdrantClient();

        const response = await qdrant.count("movie_embeddings", {
            exact: true
        });

        return res.status(200).json({
            success: true,
            collection: "movie_embeddings",
            totalIndexedMovies: response.count
        });

    } catch (error) {
        console.error("Qdrant Count Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to count indexed movies",
            error: error.message
        });
    }
};

export const getIndexingStatus = async (req, res) => {
    try {
        const totalMovies = await Movie.countDocuments();

        const indexedMovies = await Movie.countDocuments({
            embeddingVersion: EMBEDDING_VERSION
        });

        const pendingMovies = await Movie.countDocuments({
            embeddingVersion: {
                $ne: EMBEDDING_VERSION
            },
            overview: {
                $exists: true,
                $nin: ["", null]
            }
        });

        return res.status(200).json({
            success: true,
            embeddingVersion: EMBEDDING_VERSION,
            totalMovies,
            indexedMovies,
            pendingMovies
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
