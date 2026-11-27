
import { int as neo4jInteger } from "neo4j-driver";
import { getNeo4jSession } from "../config/neo4j.js";

// Safely convert Neo4j Integer or normal JavaScript number
const toNumber = (value) => {
    if (value === null || value === undefined) {
        return 0;
    }

    if (typeof value === "number") {
        return value;
    }

    if (typeof value.toNumber === "function") {
        return value.toNumber();
    }

    return Number(value);
};

export const getGraphRecommendations = async (
    tmdbId,
    limit = 10
) => {
    const session = getNeo4jSession();

    try {
        const movieId = Math.trunc(Number(tmdbId));
        const resultLimit = Math.trunc(Number(limit));

        if (!Number.isSafeInteger(movieId) || movieId <= 0) {
            throw new Error("Invalid TMDB movie ID");
        }

        if (
            !Number.isSafeInteger(resultLimit) ||
            resultLimit < 1 ||
            resultLimit > 50
        ) {
            throw new Error("Invalid recommendation limit");
        }

        const result = await session.executeRead(async (tx) => {
            return tx.run(
                `
                MATCH (liked:Movie {tmdbId: $tmdbId})

                OPTIONAL MATCH (a:Actor)-[:ACTED_IN]->(liked)
                OPTIONAL MATCH (d:Director)-[:DIRECTED]->(liked)
                OPTIONAL MATCH (liked)-[:HAS_GENRE]->(g:Genre)

                WITH liked,
                     collect(DISTINCT a) AS actors,
                     collect(DISTINCT d) AS directors,
                     collect(DISTINCT g) AS genres

                MATCH (recommended:Movie)
                WHERE recommended.tmdbId <> liked.tmdbId

                OPTIONAL MATCH (actor:Actor)-[:ACTED_IN]->(recommended)
                WHERE actor IN actors

                OPTIONAL MATCH (director:Director)-[:DIRECTED]->(recommended)
                WHERE director IN directors

                OPTIONAL MATCH (recommended)-[:HAS_GENRE]->(genre:Genre)
                WHERE genre IN genres

                WITH recommended,
                     count(DISTINCT actor) AS sharedActors,
                     count(DISTINCT director) AS sharedDirectors,
                     count(DISTINCT genre) AS sharedGenres

                WITH recommended,
                     sharedActors,
                     sharedDirectors,
                     sharedGenres,
                     sharedActors * 3 +
                     sharedDirectors * 5 +
                     sharedGenres AS score

                WHERE score > 0

                RETURN
                    recommended.tmdbId AS tmdbId,
                    recommended.title AS title,
                    recommended.rating AS rating,
                    sharedActors,
                    sharedDirectors,
                    sharedGenres,
                    score

                ORDER BY score DESC, rating DESC
                LIMIT $limit
                `,
                {
                    tmdbId: neo4jInteger(movieId),
                    limit: neo4jInteger(resultLimit)
                }
            );
        });

        return result.records.map((record) => ({
            tmdbId: toNumber(record.get("tmdbId")),
            title: record.get("title"),
            rating: toNumber(record.get("rating")),
            sharedActors: toNumber(record.get("sharedActors")),
            sharedDirectors: toNumber(record.get("sharedDirectors")),
            sharedGenres: toNumber(record.get("sharedGenres")),
            score: toNumber(record.get("score"))
        }));

    } catch (error) {
        console.error("Graph recommendation error:", error.message);
        throw error;

    } finally {
        await session.close();
    }
};
