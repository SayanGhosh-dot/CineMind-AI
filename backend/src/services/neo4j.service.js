
import Movie from "../models/movie.js";
import { getNeo4jSession } from "../config/neo4j.js";

export const syncMoviesToNeo4j = async () => {
    const session = getNeo4jSession();

    try {
        // Fetch all movies from MongoDB
        const movies = await Movie.find({}).lean();

        console.log(`Found ${movies.length} movies in MongoDB`);

        let syncedMovies = 0;

        for (const movie of movies) {
            if (!Number.isSafeInteger(movie.tmdbId)) {
                console.warn(
                    `Skipping movie with invalid TMDB ID: ${movie.title}`
                );
                continue;
            }

            // Create or update the Movie node
            // Create Genre nodes and relationships
            await session.executeWrite(async (tx) => {
                await tx.run(
                    `
                    MERGE (m:Movie {tmdbId: $tmdbId})

                    SET m.title = $title,
                        m.overview = $overview,
                        m.rating = $rating,
                        m.voteCount = $voteCount,
                        m.releaseDate = $releaseDate,
                        m.posterPath = $posterPath,
                        m.backdropPath = $backdropPath,
                        m.mongoId = $mongoId

                    WITH m

                    OPTIONAL MATCH (m)-[old:HAS_GENRE]->(g:Genre)
                    WHERE NOT g.name IN $genres
                    DELETE old

                    WITH DISTINCT m

                    UNWIND $genres AS genreName

                    MERGE (g:Genre {name: genreName})
                    MERGE (m)-[:HAS_GENRE]->(g)
                    `,
                    {
                        tmdbId: movie.tmdbId,
                        title: movie.title,
                        overview: movie.overview || "",
                        rating: movie.rating || 0,
                        voteCount: movie.voteCount || 0,
                        releaseDate: movie.releaseDate
                            ? movie.releaseDate.toISOString().slice(0, 10)
                            : "",
                        posterPath: movie.posterPath || "",
                        backdropPath: movie.backdropPath || "",
                        mongoId: movie._id.toString(),
                        genres: [
                            ...new Set(
                                (movie.genres || [])
                                    .filter(
                                        (genre) =>
                                            typeof genre === "string" &&
                                            genre.trim()
                                    )
                                    .map((genre) => genre.trim())
                            )
                        ]
                    }
                );
            });

            syncedMovies++;
        }

        console.log(
            `Neo4j sync completed: ${syncedMovies} movies synchronized`
        );

        return {
            success: true,
            totalMovies: movies.length,
            syncedMovies
        };

    } catch (error) {
        console.error("Neo4j sync failed:", error.message);
        throw error;

    } finally {
        await session.close();
    }
};
