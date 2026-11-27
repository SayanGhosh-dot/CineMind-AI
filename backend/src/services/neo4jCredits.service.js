
import Movie from "../models/movie.js";
import { getNeo4jSession } from "../config/neo4j.js";
import { fetchMovieCredits } from "./tmdbService.js";

export const syncMovieCreditsToNeo4j = async () => {
    const session = getNeo4jSession();

    try {
        const movies = await Movie.find({}).lean();

        let successfulMovies = 0;
        let failedMovies = 0;
        let totalActors = 0;
        let totalDirectors = 0;

        console.log(`Found ${movies.length} movies`);

        for (const movie of movies) {
            try {
                if (!Number.isSafeInteger(movie.tmdbId)) {
                    console.warn(`Invalid TMDB ID: ${movie.title}`);
                    failedMovies++;
                    continue;
                }

                // Fetch cast and crew from TMDB
                const { actors, directors } =
                    await fetchMovieCredits(movie.tmdbId);

                await session.executeWrite(async (tx) => {

                    // Find the existing Movie node
                    const movieResult = await tx.run(
                        `
                        MATCH (m:Movie {tmdbId: $tmdbId})
                        RETURN m
                        `,
                        {
                            tmdbId: movie.tmdbId
                        }
                    );

                    if (movieResult.records.length === 0) {
                        throw new Error(
                            `Movie not found in Neo4j: ${movie.title}`
                        );
                    }

                    // Create Actor nodes and relationships
                    await tx.run(
                        `
                        MATCH (m:Movie {tmdbId: $tmdbId})

                        UNWIND $actors AS actor

                        MERGE (a:Actor {tmdbId: actor.tmdbId})

                        SET a.name = actor.name,
                            a.profilePath = actor.profilePath

                        MERGE (a)-[r:ACTED_IN]->(m)

                        SET r.character = actor.character
                        `,
                        {
                            tmdbId: movie.tmdbId,
                            actors
                        }
                    );

                    // Create Director nodes and relationships
                    await tx.run(
                        `
                        MATCH (m:Movie {tmdbId: $tmdbId})

                        UNWIND $directors AS director

                        MERGE (d:Director {tmdbId: director.tmdbId})

                        SET d.name = director.name,
                            d.profilePath = director.profilePath

                        MERGE (d)-[:DIRECTED]->(m)
                        `,
                        {
                            tmdbId: movie.tmdbId,
                            directors
                        }
                    );
                });

                successfulMovies++;
                totalActors += actors.length;
                totalDirectors += directors.length;

                console.log(`Credits synced: ${movie.title}`);

            } catch (error) {
                failedMovies++;

                console.error(
                    `Failed to sync credits for ${movie.title}:`,
                    error.message
                );
            }
        }

        return {
            success: failedMovies === 0,
            totalMovies: movies.length,
            successfulMovies,
            failedMovies,
            totalActorsProcessed: totalActors,
            totalDirectorsProcessed: totalDirectors
        };

    } finally {
        await session.close();
    }
};
