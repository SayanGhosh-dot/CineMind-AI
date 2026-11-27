
import { useState } from "react";
import { getHybridRecommendations } from "./services/aiService";
import "./HybridRecommendations.css";

const EXAMPLE_PROMPTS = [
    "Recommend comedy movies about friendship. I want lighthearted and feel-good movies without horror or violence.",
    "Suggest mind-bending science-fiction movies with time travel and mystery.",
    "Find emotional family dramas with inspiring stories."
];

const formatScore = (value) => {
    const score = Number(value);
    return Number.isFinite(score)
        ? `${Math.round(score * 100)}%`
        : "—";
};

function HybridRecommendations({ onBack, onMovieClick }) {
    const [preferences, setPreferences] = useState("");
    const [recommendations, setRecommendations] = useState([]);
    const [extractedPreferences, setExtractedPreferences] = useState(null);
    const [exclusionPreferences, setExclusionPreferences] = useState(null);
    const [explanationMode, setExplanationMode] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [hasSearched, setHasSearched] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!preferences.trim()) {
            setError("Describe the kind of movie you want to watch.");
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setError("Your session has expired. Please log in again.");
            return;
        }

        try {
            setLoading(true);
            setError("");
            setHasSearched(true);
            setRecommendations([]);

            const data = await getHybridRecommendations(
                preferences.trim(),
                token
            );

            setRecommendations(data.recommendations || []);
            setExtractedPreferences(data.extractedPreferences || null);
            setExclusionPreferences(data.exclusionPreferences || null);
            setExplanationMode(data.explanationMode || "");

        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    const renderTags = (items = []) => {
        if (!items.length) {
            return <span className="hybrid-muted">None detected</span>;
        }

        return items.map((item) => (
            <span className="hybrid-tag" key={item}>
                {item}
            </span>
        ));
    };

    return (
        <main className="hybrid-page">

            <header className="hybrid-topbar">
                <button
                    className="hybrid-back-button"
                    onClick={onBack}
                >
                    ← Back to CineMind
                </button>

                <span className="hybrid-brand">
                    CineMind <b>AI</b>
                </span>
            </header>

            {/* HERO */}

            <section className="hybrid-hero">

                <span className="hybrid-eyebrow">
                    QDRANT + NEO4J + GEMINI
                </span>

                <h1>
                    Discover movies that <span>get you.</span>
                </h1>

                <p>
                    Tell us what you feel like watching.
                    CineMind combines semantic search, movie
                    graph connections and your preferences
                    to find relevant recommendations.
                </p>

            </section>

            {/* PREFERENCE INPUT */}

            <section className="hybrid-search-panel">

                <form onSubmit={handleSubmit}>

                    <label htmlFor="hybrid-preferences">
                        Describe your ideal movie
                    </label>

                    <textarea
                        id="hybrid-preferences"
                        value={preferences}
                        onChange={(event) =>
                            setPreferences(event.target.value)
                        }
                        placeholder="I want funny movies about friendship, with a lighthearted and feel-good mood. Avoid horror and violence..."
                        rows={5}
                        maxLength={1500}
                    />

                    <div className="hybrid-form-footer">

                        <span>
                            {preferences.length}/1500 characters
                        </span>

                        <button
                            type="submit"
                            disabled={loading}
                        >
                            {loading
                                ? "Finding your movies..."
                                : "✦ Find my movies"}
                        </button>

                    </div>

                </form>

                <div className="hybrid-examples">

                    <span>Try an example</span>

                    <div>
                        {EXAMPLE_PROMPTS.map((prompt) => (
                            <button
                                type="button"
                                key={prompt}
                                onClick={() => {
                                    setPreferences(prompt);
                                    setError("");
                                }}
                            >
                                {prompt.length > 78
                                    ? `${prompt.slice(0, 75)}...`
                                    : prompt}
                            </button>
                        ))}
                    </div>

                </div>

            </section>

            {/* ERROR */}

            {error && (
                <div className="hybrid-error" role="alert">
                    <strong>Unable to get recommendations</strong>
                    <p>{error}</p>
                </div>
            )}

            {/* LOADING */}

            {loading && (
                <div className="hybrid-loading">

                    <div className="hybrid-spinner"></div>

                    <h2>
                        Finding your next favourite movie
                    </h2>

                    <p>
                        Searching movie meanings and connections...
                    </p>

                </div>
            )}

            {/* RESULTS */}

            {!loading && hasSearched && !error && (

                <section className="hybrid-results">

                    <div className="hybrid-results-heading">

                        <div>
                            <span className="hybrid-eyebrow">
                                YOUR PERSONALIZED RESULTS
                            </span>

                            <h2>Recommended for you</h2>

                            <p>
                                {recommendations.length} movies found
                            </p>
                        </div>

                        {explanationMode && (
                            <span className={`hybrid-mode ${
                                explanationMode === "fallback"
                                    ? "fallback"
                                    : ""
                            }`}>
                                {explanationMode === "fallback"
                                    ? "Metadata-based explanations"
                                    : "Gemini explanations"}
                            </span>
                        )}

                    </div>

                    {/* EXTRACTED PREFERENCES */}

                    {extractedPreferences && (

                        <div className="hybrid-preference-summary">

                            <h3>What we understood</h3>

                            <div className="hybrid-preference-groups">

                                <div>
                                    <b>Genres</b>
                                    {renderTags(extractedPreferences.genres)}
                                </div>

                                <div>
                                    <b>Themes</b>
                                    {renderTags(extractedPreferences.themes)}
                                </div>

                                <div>
                                    <b>Moods</b>
                                    {renderTags(extractedPreferences.moods)}
                                </div>

                                <div>
                                    <b>Keywords</b>
                                    {renderTags(extractedPreferences.keywords)}
                                </div>

                                <div>
                                    <b>Excluded genres</b>
                                    {renderTags(
                                        exclusionPreferences?.excludeGenres || []
                                    )}
                                </div>

                                <div>
                                    <b>Excluded content</b>
                                    {renderTags(
                                        exclusionPreferences?.excludeKeywords || []
                                    )}
                                </div>

                            </div>

                        </div>
                    )}

                    {/* EMPTY RESULTS */}

                    {recommendations.length === 0 ? (

                        <div className="hybrid-empty">
                            <h3>No matching movies found</h3>
                            <p>
                                Try changing your preferences or
                                relaxing some exclusions.
                            </p>
                        </div>

                    ) : (

                        <div className="hybrid-movie-list">

                            {recommendations.map((movie, index) => (

                                <article
                                    className="hybrid-movie-card"
                                    key={movie.tmdbId || movie.id}
                                >

                                    {/* POSTER */}

                                    <button
                                        type="button"
                                        className="hybrid-poster-button"
                                        onClick={() =>
                                            onMovieClick?.(movie.id)
                                        }
                                        aria-label={`Open ${movie.title} details`}
                                    >

                                        {movie.posterUrl ? (
                                            <img
                                                src={movie.posterUrl}
                                                alt={movie.title}
                                                loading="lazy"
                                            />
                                        ) : (
                                            <span className="hybrid-no-poster">
                                                No poster
                                            </span>
                                        )}

                                        <span className="hybrid-rank">
                                            #{index + 1}
                                        </span>

                                    </button>

                                    <div className="hybrid-movie-content">

                                        {/* TITLE AND SCORE */}

                                        <div className="hybrid-title-row">

                                            <div>
                                                <h3>{movie.title}</h3>

                                                <p className="hybrid-movie-meta">
                                                    ★ {Number(movie.rating || 0).toFixed(1)}

                                                    {movie.releaseDate
                                                        ? ` · ${new Date(movie.releaseDate).getFullYear()}`
                                                        : ""}
                                                </p>
                                            </div>

                                            <span className="hybrid-final-score">
                                                {formatScore(movie.scores?.final)}
                                                <small>match score</small>
                                            </span>

                                        </div>

                                        {/* GENRES */}

                                        <div className="hybrid-genres">

                                            {(movie.genres || []).map((genre) => (
                                                <span key={genre}>
                                                    {genre}
                                                </span>
                                            ))}

                                        </div>

                                        {/* OVERVIEW */}

                                        <p className="hybrid-overview">
                                            {movie.overview || "No overview available."}
                                        </p>

                                        {/* AI EXPLANATION */}

                                        <div className="hybrid-reason">

                                            <b>Why this movie?</b>

                                            <p>
                                                {movie.reason ||
                                                    "Selected based on your preferences and movie relationships."}
                                            </p>

                                        </div>

                                        {/* HYBRID SCORES */}

                                        <div className="hybrid-score-grid">

                                            <div>
                                                <span>Semantic</span>
                                                <b>{formatScore(movie.scores?.semantic)}</b>
                                            </div>

                                            <div>
                                                <span>Graph</span>
                                                <b>{formatScore(movie.scores?.graph)}</b>
                                            </div>

                                            <div>
                                                <span>Genre</span>
                                                <b>{formatScore(movie.scores?.genre)}</b>
                                            </div>

                                            <div>
                                                <span>Theme</span>
                                                <b>{formatScore(movie.scores?.theme)}</b>
                                            </div>

                                            <div>
                                                <span>Mood</span>
                                                <b>{formatScore(movie.scores?.mood)}</b>
                                            </div>

                                            <div>
                                                <span>Rating</span>
                                                <b>{formatScore(movie.scores?.rating)}</b>
                                            </div>

                                        </div>

                                        {/* SOURCES AND DETAILS */}

                                        <div className="hybrid-card-footer">

                                            <div className="hybrid-sources">
                                                {(movie.sources || []).map((source) => (
                                                    <span key={source}>
                                                        {source}
                                                    </span>
                                                ))}
                                            </div>

                                            <button
                                                type="button"
                                                className="hybrid-details-button"
                                                onClick={() =>
                                                    onMovieClick?.(movie.id)
                                                }
                                            >
                                                View movie details →
                                            </button>

                                        </div>

                                    </div>

                                </article>

                            ))}

                        </div>
                    )}

                </section>
            )}

            <footer className="hybrid-footer">
                Recommendations combine semantic similarity,
                graph relationships, movie metadata and your
                stated preferences.
            </footer>

        </main>
    );
}

export default HybridRecommendations;
