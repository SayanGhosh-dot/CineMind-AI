
import { useEffect, useState } from "react";

import {
    getWatchlist,
    removeFromWatchlist
} from "./services/watchlistService";

function Watchlist({ onBack, onMovieClick }) {
    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchWatchlist = async () => {
        try {
            setLoading(true);
            setError("");

            const token = localStorage.getItem("token");
            const data = await getWatchlist(token);

            setMovies(data.watchlist || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWatchlist();
    }, []);

    const handleRemove = async (movieId) => {
        try {
            const token = localStorage.getItem("token");

            await removeFromWatchlist(movieId, token);

            setMovies((currentMovies) =>
                currentMovies.filter(
                    (movie) => String(movie._id) !== String(movieId)
                )
            );
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="watchlist-page">

            <button className="back-button" onClick={onBack}>
                ← Back to Home
            </button>

            <div className="watchlist-heading">
                <span>YOUR PERSONAL COLLECTION</span>
                <h1>My Watchlist</h1>
                <p>All the movies you want to watch, in one place.</p>
            </div>

            {loading && (
                <p className="loading-message">
                    Loading your watchlist...
                </p>
            )}

            {error && (
                <p className="error">{error}</p>
            )}

            {!loading && !error && movies.length === 0 && (
                <div className="empty-watchlist">
                    <h2>Your watchlist is empty</h2>
                    <p>Add movies to your watchlist to see them here.</p>

                    <button onClick={onBack}>
                        Discover Movies
                    </button>
                </div>
            )}

            {!loading && movies.length > 0 && (
                <div className="dynamic-movie-grid">

                    {movies.map((movie) => (
                        <article
                            className="dynamic-movie-card"
                            key={movie._id}
                        >

                            <div
                                className="dynamic-poster"
                                onClick={() => onMovieClick(movie._id)}
                            >
                                <img
                                    src={movie.posterUrl}
                                    alt={movie.title}
                                />

                                <span className="movie-rating">
                                    ★ {Number(movie.rating || 0).toFixed(1)}
                                </span>
                            </div>

                            <div className="dynamic-movie-info">
                                <h3>{movie.title}</h3>

                                <p>
                                    {movie.releaseDate
                                        ? new Date(movie.releaseDate).getFullYear()
                                        : "Release date unavailable"}
                                </p>

                                <button
                                    className="watchlist-remove-button"
                                    onClick={() => handleRemove(movie._id)}
                                >
                                    Remove from Watchlist
                                </button>
                            </div>

                        </article>
                    ))}

                </div>
            )}

        </div>
    );
}

export default Watchlist;
