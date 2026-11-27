
import { useEffect, useMemo, useState } from "react";

import Auth from "./Auth";
import MovieDetails from "./MovieDetails";
import Watchlist from "./Watchlist";
import Chatbot from "./Chatbot";
import HybridRecommendations from "./HybridRecommendations";

import { getMovies } from "./services/movieService";
import { getRAGRecommendations } from "./services/aiService";

import "./App.css";

function App() {
    const [user, setUser] = useState(null);
    const [showWatchlist, setShowWatchlist] = useState(false);
    const [showChatbot, setShowChatbot] = useState(false);
    const [showHybridRecommendations, setShowHybridRecommendations] =
        useState(false);

    // Remember which page should reopen after viewing movie details.
    const [returnToChatbot, setReturnToChatbot] = useState(false);
    const [returnToHybridRecommendations, setReturnToHybridRecommendations] =
        useState(false);

    // Movie states
    const [movies, setMovies] = useState([]);
    const [moviesLoading, setMoviesLoading] = useState(true);
    const [movieError, setMovieError] = useState("");

    // Hero slider
    const [heroIndex, setHeroIndex] = useState(0);

    // Search and genre filters
    const [search, setSearch] = useState("");
    const [selectedGenre, setSelectedGenre] = useState("All");

    // Existing RAG recommendation states
    const [preferences, setPreferences] = useState("");
    const [recommendations, setRecommendations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Movie details
    const [selectedMovieId, setSelectedMovieId] = useState(null);

    // ==================================
    // FETCH MOVIES
    // ==================================

    useEffect(() => {
        const fetchMovies = async () => {
            try {
                setMoviesLoading(true);
                setMovieError("");

                const data = await getMovies();
                setMovies(data);
            } catch (err) {
                setMovieError(err.message);
            } finally {
                setMoviesLoading(false);
            }
        };

        fetchMovies();
    }, []);

    // ==================================
    // AUTOMATIC HERO SLIDER
    // ==================================

    useEffect(() => {
        if (movies.length <= 1) return;

        const interval = setInterval(() => {
            setHeroIndex(
                (current) => (current + 1) % movies.length
            );
        }, 2000);

        return () => clearInterval(interval);
    }, [movies]);

    // ==================================
    // DYNAMIC GENRES
    // ==================================

    const genres = useMemo(() => {
        const allGenres = movies.flatMap(
            (movie) => movie.genres || []
        );

        return ["All", ...new Set(allGenres)].slice(0, 10);
    }, [movies]);

    // ==================================
    // SEARCH AND FILTER
    // ==================================

    const filteredMovies = useMemo(() => {
        return movies.filter((movie) => {
            const matchesSearch = movie.title
                ?.toLowerCase()
                .includes(search.toLowerCase());

            const matchesGenre =
                selectedGenre === "All" ||
                movie.genres?.includes(selectedGenre);

            return matchesSearch && matchesGenre;
        });
    }, [movies, search, selectedGenre]);

    // ==================================
    // TRENDING MOVIES
    // ==================================

    const trendingMovies = useMemo(() => {
        return [...movies]
            .sort(
                (a, b) =>
                    (b.voteCount || 0) - (a.voteCount || 0)
            )
            .slice(0, 10);
    }, [movies]);

    // ==================================
    // TOP RATED MOVIES
    // ==================================

    const topRatedMovies = useMemo(() => {
        return [...movies]
            .sort(
                (a, b) =>
                    (b.rating || 0) - (a.rating || 0)
            )
            .slice(0, 10);
    }, [movies]);

    // ==================================
    // FEATURED MOVIE
    // ==================================

    const featuredMovie = movies[heroIndex] || movies[0];

    // ==================================
    // EXISTING RAG RECOMMENDATIONS
    // ==================================

    const handleRecommend = async () => {
        if (!preferences.trim()) {
            setError("Please describe the movie you want to watch.");
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setError("Please log in again.");
            return;
        }

        try {
            setLoading(true);
            setError("");
            setRecommendations([]);

            const data = await getRAGRecommendations(
                preferences,
                token
            );

            setRecommendations(data.recommendations || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // ==================================
    // LOGOUT
    // ==================================

    const handleLogout = () => {
        localStorage.removeItem("token");
        sessionStorage.removeItem("cinemind-chat");

        setUser(null);
        setRecommendations([]);
        setSelectedMovieId(null);

        setShowWatchlist(false);
        setShowChatbot(false);
        setShowHybridRecommendations(false);

        setReturnToChatbot(false);
        setReturnToHybridRecommendations(false);
    };

    // ==================================
    // OPEN MOVIE DETAILS FROM CHATBOT
    // ==================================

    const handleChatMovieClick = (movieId) => {
        if (!movieId) return;

        setReturnToChatbot(true);
        setReturnToHybridRecommendations(false);

        setShowChatbot(false);
        setSelectedMovieId(movieId);
    };

    // ==================================
    // OPEN MOVIE DETAILS FROM HYBRID AI
    // ==================================

    const handleHybridMovieClick = (movieId) => {
        if (!movieId) return;

        setReturnToHybridRecommendations(true);
        setReturnToChatbot(false);

        setShowHybridRecommendations(false);
        setSelectedMovieId(movieId);
    };

    // ==================================
    // BACK FROM MOVIE DETAILS
    // ==================================

    const handleMovieDetailsBack = () => {
        setSelectedMovieId(null);

        if (returnToChatbot) {
            setShowChatbot(true);
            setReturnToChatbot(false);
            return;
        }

        if (returnToHybridRecommendations) {
            setShowHybridRecommendations(true);
            setReturnToHybridRecommendations(false);
        }
    };

    // ==================================
    // REUSABLE MOVIE CARDS
    // ==================================

    const renderMovieCards = (movieList) => {
        if (!movieList.length) {
            return (
                <p className="empty-message">
                    No movies found.
                </p>
            );
        }

        return (
            <div className="dynamic-movie-grid">
                {movieList.map((movie) => (
                    <article
                        className="dynamic-movie-card"
                        key={movie._id}
                        onClick={() =>
                            setSelectedMovieId(movie._id)
                        }
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                            if (
                                e.key === "Enter" ||
                                e.key === " "
                            ) {
                                e.preventDefault();
                                setSelectedMovieId(movie._id);
                            }
                        }}
                    >
                        <div className="dynamic-poster">
                            <img
                                src={movie.posterUrl}
                                alt={movie.title}
                                loading="lazy"
                            />

                            <span className="movie-rating">
                                ★ {Number(movie.rating || 0).toFixed(1)}
                            </span>
                        </div>

                        <div className="dynamic-movie-info">
                            <h3>{movie.title}</h3>

                            <p>
                                {movie.releaseDate
                                    ? new Date(
                                        movie.releaseDate
                                    ).getFullYear()
                                    : "Release date unavailable"}
                            </p>

                            <div className="genre-tags">
                                {(movie.genres || [])
                                    .slice(0, 2)
                                    .map((genre) => (
                                        <span key={genre}>
                                            {genre}
                                        </span>
                                    ))}
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        );
    };

    // ==================================
    // AUTHENTICATION
    // ==================================

    if (!user) {
        return <Auth onLogin={setUser} />;
    }

    // ==================================
    // MOVIE DETAILS PAGE
    // ==================================

    if (selectedMovieId) {
        return (
            <MovieDetails
                movieId={selectedMovieId}
                userId={user?._id || user?.id}
                onBack={handleMovieDetailsBack}
            />
        );
    }

    // ==================================
    // WATCHLIST PAGE
    // ==================================

    if (showWatchlist) {
        return (
            <Watchlist
                onBack={() => setShowWatchlist(false)}
                onMovieClick={(id) => {
                    setShowWatchlist(false);
                    setReturnToChatbot(false);
                    setReturnToHybridRecommendations(false);
                    setSelectedMovieId(id);
                }}
            />
        );
    }

    // ==================================
    // AI CHATBOT PAGE
    // ==================================

    if (showChatbot) {
        return (
            <Chatbot
                onBack={() => setShowChatbot(false)}
                onMovieClick={handleChatMovieClick}
            />
        );
    }

    // ==================================
    // HYBRID RECOMMENDATIONS PAGE
    // ==================================

    if (showHybridRecommendations) {
        return (
            <HybridRecommendations
                onBack={() => setShowHybridRecommendations(false)}
                onMovieClick={handleHybridMovieClick}
            />
        );
    }

    // ==================================
    // HOMEPAGE
    // ==================================

    return (
        <div className="dynamic-home">

            {/* NAVIGATION */}

            <nav className="dynamic-navbar">

                <a href="#home" className="dynamic-brand">
                    CineMind <span>AI</span>
                </a>

                <div className="dynamic-nav-links">

                    <a
                        href="#home"
                        onClick={() => {
                            setShowWatchlist(false);
                            setShowChatbot(false);
                            setShowHybridRecommendations(false);
                        }}
                    >
                        Home
                    </a>

                    <a
                        href="#trending"
                        onClick={() => {
                            setShowWatchlist(false);
                            setShowChatbot(false);
                            setShowHybridRecommendations(false);
                        }}
                    >
                        Trending
                    </a>

                    <a
                        href="#discover"
                        onClick={() => {
                            setShowWatchlist(false);
                            setShowChatbot(false);
                            setShowHybridRecommendations(false);
                        }}
                    >
                        Discover
                    </a>

                    <a
                        href="#ai"
                        onClick={() => {
                            setShowWatchlist(false);
                            setShowChatbot(false);
                            setShowHybridRecommendations(false);
                        }}
                    >
                        AI Recommendations
                    </a>

                    <button
                        onClick={() => {
                            setShowWatchlist(false);
                            setShowHybridRecommendations(false);
                            setShowChatbot(true);
                        }}
                    >
                        AI Chatbot
                    </button>

                    {/* NEW HYBRID AI NAVIGATION */}

                    <button
                        onClick={() => {
                            setShowWatchlist(false);
                            setShowChatbot(false);

                            setReturnToChatbot(false);
                            setReturnToHybridRecommendations(false);

                            setShowHybridRecommendations(true);
                        }}
                    >
                        Hybrid AI
                    </button>

                    <button
                        onClick={() => {
                            setShowChatbot(false);
                            setShowHybridRecommendations(false);
                            setShowWatchlist(true);
                        }}
                    >
                        My Watchlist
                    </button>

                </div>

                <div className="dynamic-user">
                    <span>{user.name}</span>

                    <button onClick={handleLogout}>
                        Logout
                    </button>
                </div>

            </nav>

            {/* HERO SECTION */}

            <section className="dynamic-hero" id="home">

                {featuredMovie?.backdropUrl && (
                    <img
                        key={featuredMovie._id}
                        className="hero-backdrop"
                        src={featuredMovie.backdropUrl}
                        alt={featuredMovie.title}
                    />
                )}

                <div className="hero-overlay"></div>

                <div className="dynamic-hero-content">

                    <span className="hero-label">
                        YOUR PERSONAL MOVIE UNIVERSE
                    </span>

                    <h1>
                        Discover stories.
                        <br />
                        <span>Find your next obsession.</span>
                    </h1>

                    <p>
                        Explore stories and discover movies
                        that match your mood with CineMind AI.
                    </p>

                    {featuredMovie && (
                        <div className="featured-details">

                            <h2>{featuredMovie.title}</h2>

                            <p className="featured-rating">
                                ★ {Number(featuredMovie.rating || 0).toFixed(1)} / 10
                            </p>

                            <p className="featured-overview">
                                {featuredMovie.overview ||
                                    "Discover this story and explore more movies in your personal movie universe."}
                            </p>

                            <button
                                type="button"
                                className="hero-explore-button"
                                onClick={() =>
                                    setSelectedMovieId(featuredMovie._id)
                                }
                            >
                                Explore Movie <span aria-hidden="true">→</span>
                            </button>

                        </div>
                    )}

                </div>

            </section>

            {/* MAIN CONTENT */}

            <main className="dynamic-main">

                {/* LOADING */}

                {moviesLoading && (
                    <p className="loading-message">
                        Loading your movie universe...
                    </p>
                )}

                {/* MOVIE ERROR */}

                {movieError && (
                    <p className="error">
                        {movieError}
                    </p>
                )}

                {/* EMPTY DATABASE */}

                {!moviesLoading &&
                    !movieError &&
                    movies.length === 0 && (
                        <p className="empty-message">
                            No movies found in your database.
                            Import movies first.
                        </p>
                    )}

                {/* MOVIE SECTIONS */}

                {!moviesLoading && movies.length > 0 && (
                    <>

                        {/* TRENDING */}

                        <section
                            className="dynamic-section"
                            id="trending"
                        >
                            <div className="dynamic-section-heading">
                                <div>
                                    <span>POPULAR RIGHT NOW</span>
                                    <h2>Trending Movies 🔥</h2>
                                </div>
                            </div>

                            {renderMovieCards(trendingMovies)}
                        </section>

                        {/* TOP RATED */}

                        <section className="dynamic-section">

                            <div className="dynamic-section-heading">
                                <div>
                                    <span>THE BEST OF THE COLLECTION</span>
                                    <h2>Top Rated Movies ⭐</h2>
                                </div>
                            </div>

                            {renderMovieCards(topRatedMovies)}

                        </section>

                        {/* DISCOVER */}

                        <section
                            className="dynamic-section"
                            id="discover"
                        >

                            <div className="dynamic-section-heading">
                                <div>
                                    <span>EXPLORE YOUR NEXT STORY</span>
                                    <h2>Discover Movies</h2>
                                </div>
                            </div>

                            {/* SEARCH */}

                            <input
                                className="movie-search"
                                type="text"
                                placeholder="Search movies by title..."
                                value={search}
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                            />

                            {/* GENRE FILTER */}

                            <div className="genre-filter">
                                {genres.map((genre) => (
                                    <button
                                        key={genre}
                                        className={
                                            selectedGenre === genre
                                                ? "genre-button active"
                                                : "genre-button"
                                        }
                                        onClick={() =>
                                            setSelectedGenre(genre)
                                        }
                                    >
                                        {genre}
                                    </button>
                                ))}
                            </div>

                            {renderMovieCards(filteredMovies)}

                        </section>

                    </>
                )}

                {/* EXISTING RAG AI RECOMMENDATIONS */}

                <section
                    className="dynamic-ai-section"
                    id="ai"
                >

                    <span>
                        POWERED BY GEMINI + QDRANT
                    </span>

                    <h2>
                        Let AI Find Your Perfect Movie
                    </h2>

                    <p>
                        Describe your mood, favourite genres or
                        the kind of story you want to experience.
                    </p>

                    <textarea
                        value={preferences}
                        onChange={(e) =>
                            setPreferences(e.target.value)
                        }
                        placeholder="I want a mind-bending science-fiction movie with an emotional story..."
                    />

                    <button
                        onClick={handleRecommend}
                        disabled={loading}
                    >
                        {loading
                            ? "Finding Movies..."
                            : "✦ Get AI Recommendations"}
                    </button>

                    {error && (
                        <p className="error">
                            {error}
                        </p>
                    )}

                    {/* RAG RESULTS */}

                    {recommendations.length > 0 && (
                        <div className="ai-results">

                            <h2>Recommended For You</h2>

                            <div className="dynamic-movie-grid">

                                {recommendations.map((movie) => (
                                    <article
                                        className="dynamic-movie-card"
                                        key={movie.tmdbId}
                                        onClick={() =>
                                            setSelectedMovieId(movie.id)
                                        }
                                        role="button"
                                        tabIndex={0}
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === "Enter" ||
                                                e.key === " "
                                            ) {
                                                e.preventDefault();
                                                setSelectedMovieId(movie.id);
                                            }
                                        }}
                                    >

                                        <div className="dynamic-poster">
                                            <img
                                                src={movie.posterUrl}
                                                alt={movie.title}
                                                loading="lazy"
                                            />
                                        </div>

                                        <div className="dynamic-movie-info">

                                            <h3>{movie.title}</h3>

                                            <p>
                                                ★ {movie.rating}
                                            </p>

                                            <p>
                                                {movie.overview}
                                            </p>

                                            <div className="ai-reason">

                                                <strong>
                                                    Why AI recommended it:
                                                </strong>

                                                <p>{movie.reason}</p>

                                            </div>

                                        </div>

                                    </article>
                                ))}

                            </div>

                        </div>
                    )}

                </section>

            </main>

            {/* FOOTER */}

            <footer className="dynamic-footer">

                <h2>CineMind AI</h2>

                <p>
                    Discover stories. Explore emotions.
                    Find your next movie.
                </p>

                <span>
                    © 2026 CineMind AI
                </span>

            </footer>

        </div>
    );
}

export default App;
