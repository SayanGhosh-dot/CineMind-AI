
import { useEffect, useState } from "react";

import { getMovieById } from "./services/movieService";

import {
    getWatchlist,
    addToWatchlist,
    removeFromWatchlist
} from "./services/watchlistService";

import {
    getMovieReviews,
    createReview,
    updateReview,
    deleteReview,
    summarizeReviews
} from "./services/reviewService";

function MovieDetails({ movieId, userId, onBack }) {

    // Movie states
    const [movie, setMovie] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Watchlist states
    const [isInWatchlist, setIsInWatchlist] = useState(false);
    const [watchlistLoading, setWatchlistLoading] = useState(false);
    const [watchlistMessage, setWatchlistMessage] = useState("");

    // Review states
    const [reviews, setReviews] = useState([]);
    const [reviewRating, setReviewRating] = useState(10);
    const [reviewComment, setReviewComment] = useState("");

    const [reviewLoading, setReviewLoading] = useState(false);
    const [reviewSubmitting, setReviewSubmitting] = useState(false);
    const [reviewError, setReviewError] = useState("");
    const [reviewMessage, setReviewMessage] = useState("");

    const [editingReviewId, setEditingReviewId] = useState(null);
    const [editRating, setEditRating] = useState(10);
    const [editComment, setEditComment] = useState("");
    const [deletingReviewId, setDeletingReviewId] = useState(null);

    // AI summary states
    const [aiSummary, setAiSummary] = useState(null);
    const [summaryLoading, setSummaryLoading] = useState(false);
    const [summaryError, setSummaryError] = useState("");

    // ==================================
    // FETCH MOVIE DETAILS AND WATCHLIST
    // ==================================

    useEffect(() => {
        const fetchDetails = async () => {
            try {
                setLoading(true);
                setError("");

                const data = await getMovieById(movieId);
                setMovie(data);

                const token = localStorage.getItem("token");

                if (token) {
                    const watchlistData = await getWatchlist(token);
                    const watchlist = watchlistData.watchlist || [];

                    const alreadyAdded = watchlist.some(
                        (item) =>
                            String(item._id) === String(data._id)
                    );

                    setIsInWatchlist(alreadyAdded);
                } else {
                    setIsInWatchlist(false);
                }

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchDetails();
    }, [movieId]);

    // ==================================
    // FETCH MOVIE REVIEWS
    // ==================================

    const fetchReviews = async () => {
        try {
            setReviewLoading(true);
            setReviewError("");

            const data = await getMovieReviews(movieId);

            setReviews(data.reviews || []);

        } catch (err) {
            setReviewError(err.message);
        } finally {
            setReviewLoading(false);
        }
    };

    useEffect(() => {
        fetchReviews();
    }, [movieId]);

    // ==================================
    // ADD OR REMOVE FROM WATCHLIST
    // ==================================

    const handleWatchlist = async () => {
        const token = localStorage.getItem("token");

        if (!token) {
            setWatchlistMessage("Please log in again.");
            return;
        }

        try {
            setWatchlistLoading(true);
            setWatchlistMessage("");

            if (isInWatchlist) {
                await removeFromWatchlist(movie._id, token);

                setIsInWatchlist(false);
                setWatchlistMessage(
                    "Movie removed from your watchlist."
                );
            } else {
                await addToWatchlist(movie._id, token);

                setIsInWatchlist(true);
                setWatchlistMessage(
                    "Movie added to your watchlist!"
                );
            }

        } catch (err) {
            setWatchlistMessage(err.message);
        } finally {
            setWatchlistLoading(false);
        }
    };

    // ==================================
    // SUBMIT REVIEW
    // ==================================

    const handleSubmitReview = async (e) => {
        e.preventDefault();

        const token = localStorage.getItem("token");

        if (!token) {
            setReviewError("Please log in again.");
            return;
        }

        if (!reviewComment.trim()) {
            setReviewError("Please write a review.");
            return;
        }

        try {
            setReviewSubmitting(true);
            setReviewError("");
            setReviewMessage("");

            await createReview(
                movieId,
                {
                    rating: Number(reviewRating),
                    comment: reviewComment.trim()
                },
                token
            );

            setReviewComment("");
            setReviewRating(10);

            await fetchReviews();

            setReviewMessage(
                "Your review was submitted successfully!"
            );

        } catch (err) {
            setReviewError(err.message);
        } finally {
            setReviewSubmitting(false);
        }
    };

    // ==================================
    // EDIT REVIEW
    // ==================================

    const handleEditClick = (review) => {
        setEditingReviewId(review._id);
        setEditRating(review.rating);
        setEditComment(review.comment);
        setReviewError("");
        setReviewMessage("");
    };

    // ==================================
    // UPDATE REVIEW
    // ==================================

    const handleUpdateReview = async (e) => {
        e.preventDefault();

        const token = localStorage.getItem("token");

        if (!token) {
            setReviewError("Please log in again.");
            return;
        }

        if (!editComment.trim()) {
            setReviewError("Review comment cannot be empty.");
            return;
        }

        try {
            setReviewSubmitting(true);
            setReviewError("");

            await updateReview(
                editingReviewId,
                {
                    rating: Number(editRating),
                    comment: editComment.trim()
                },
                token
            );

            setEditingReviewId(null);
            setEditComment("");
            setEditRating(10);

            await fetchReviews();

            setReviewMessage("Review updated successfully!");

        } catch (err) {
            setReviewError(err.message);
        } finally {
            setReviewSubmitting(false);
        }
    };

    // ==================================
    // DELETE REVIEW
    // ==================================

    const handleDeleteReview = async (reviewId) => {
        if (deletingReviewId) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this review?"
        );

        if (!confirmed) return;

        const token = localStorage.getItem("token");

        if (!token) {
            setReviewError("Please log in again.");
            return;
        }

        try {
            setDeletingReviewId(reviewId);
            setReviewError("");
            setReviewMessage("");

            await deleteReview(reviewId, token);

            setReviews((currentReviews) =>
                currentReviews.filter(
                    (review) => String(review._id) !== String(reviewId)
                )
            );

            setEditingReviewId(null);
            setReviewMessage("Review deleted successfully!");

        } catch (err) {
            setReviewError(err.message);
        } finally {
            setDeletingReviewId(null);
        }
    };

    // ==================================
    // AI REVIEW SUMMARIZATION
    // ==================================

    const handleSummarizeReviews = async () => {
        const token = localStorage.getItem("token");

        if (!token) {
            setSummaryError("Please log in to generate an AI summary.");
            return;
        }

        try {
            setSummaryLoading(true);
            setSummaryError("");
            setAiSummary(null);

            const data = await summarizeReviews(movieId, token);

            setAiSummary(data.summary);

        } catch (err) {
            setSummaryError(err.message);
        } finally {
            setSummaryLoading(false);
        }
    };

    // ==================================
    // LOADING SCREEN
    // ==================================

    if (loading) {
        return (
            <div className="details-loading">
                Loading movie details...
            </div>
        );
    }

    // ==================================
    // ERROR SCREEN
    // ==================================

    if (error || !movie) {
        return (
            <div className="details-loading">
                <p>{error || "Movie not found."}</p>

                <button onClick={onBack}>
                    Go Back
                </button>
            </div>
        );
    }

    // ==================================
    // MAIN UI
    // ==================================

    return (
        <div className="movie-details-page">

            {/* MOVIE INFORMATION */}

            <div
                className="details-backdrop"
                style={{
                    backgroundImage: `
                        linear-gradient(
                            90deg,
                            #080910 5%,
                            #080910dd 55%,
                            #08091066
                        ),
                        linear-gradient(
                            0deg,
                            #080910,
                            transparent
                        ),
                        url(${movie.backdropUrl})
                    `
                }}
            >

                <button
                    className="back-button"
                    onClick={onBack}
                >
                    ← Back to Home
                </button>

                <div className="details-content">

                    <img
                        src={movie.posterUrl}
                        alt={movie.title}
                        className="details-poster"
                    />

                    <div className="details-info">

                        <span className="details-label">
                            MOVIE DETAILS
                        </span>

                        <h1>{movie.title}</h1>

                        <p className="details-rating">
                            ★ {movie.rating} / 10
                        </p>

                        <p>
                            Release Date:{" "}
                            {movie.releaseDate
                                ? new Date(
                                    movie.releaseDate
                                ).toLocaleDateString()
                                : "Not available"}
                        </p>

                        <div className="details-genres">
                            {(movie.genres || []).map((genre) => (
                                <span key={genre}>
                                    {genre}
                                </span>
                            ))}
                        </div>

                        <h3>Overview</h3>

                        <p className="details-overview">
                            {movie.overview || "No overview available."}
                        </p>

                        {/* WATCHLIST BUTTON */}

                        <button
                            className="watchlist-button"
                            onClick={handleWatchlist}
                            disabled={watchlistLoading}
                        >
                            {watchlistLoading
                                ? "Please wait..."
                                : isInWatchlist
                                    ? "✓ Remove from Watchlist"
                                    : "+ Add to Watchlist"}
                        </button>

                        {watchlistMessage && (
                            <p className="watchlist-message">
                                {watchlistMessage}
                            </p>
                        )}

                    </div>

                </div>

            </div>

            {/* ==================================
                REVIEW SECTION
            ================================== */}

            <section className="movie-reviews">

                <h2>Ratings & Reviews</h2>

                <p className="review-subtitle">
                    Share your thoughts about this movie.
                </p>

                {/* REVIEW FORM */}

                <form
                    onSubmit={handleSubmitReview}
                    className="review-form"
                >

                    <label htmlFor="review-rating">
                        Your Rating
                    </label>

                    <select
                        id="review-rating"
                        value={reviewRating}
                        onChange={(e) =>
                            setReviewRating(Number(e.target.value))
                        }
                    >
                        {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(
                            (rating) => (
                                <option
                                    key={rating}
                                    value={rating}
                                >
                                    {rating} / 10
                                </option>
                            )
                        )}
                    </select>

                    <label htmlFor="review-comment">
                        Write Your Review
                    </label>

                    <textarea
                        id="review-comment"
                        value={reviewComment}
                        onChange={(e) =>
                            setReviewComment(e.target.value)
                        }
                        placeholder="What did you think about this movie?"
                        rows={4}
                        maxLength={1000}
                    />

                    <button
                        type="submit"
                        disabled={reviewSubmitting}
                    >
                        {reviewSubmitting
                            ? "Submitting..."
                            : "Submit Review"}
                    </button>

                </form>

                {/* REVIEW MESSAGES */}

                {reviewError && (
                    <p className="error">
                        {reviewError}
                    </p>
                )}

                {reviewMessage && (
                    <p className="watchlist-message">
                        {reviewMessage}
                    </p>
                )}

                {/* COMMUNITY REVIEWS */}

                <h3>Community Reviews</h3>

                {reviewLoading && <p>Loading reviews...</p>}

                {!reviewLoading && reviews.length === 0 && (
                    <p>
                        No reviews yet. Be the first to review this movie!
                    </p>
                )}

                {!reviewLoading && reviews.map((review) => {

                    const reviewUserId =
                        typeof review.user === "object"
                            ? review.user?._id || review.user?.id
                            : review.user;

                    const isMyReview =
                        reviewUserId != null &&
                        userId != null &&
                        String(reviewUserId) === String(userId);

                    return (
                        <div className="review-card" key={review._id}>

                            <h4>
                                {review.user?.name || "Movie Viewer"}
                            </h4>

                            {/* EDIT FORM */}

                            {editingReviewId === review._id ? (

                                <form
                                    className="review-form"
                                    onSubmit={handleUpdateReview}
                                >

                                    <label>Update Rating</label>

                                    <select
                                        value={editRating}
                                        onChange={(e) =>
                                            setEditRating(Number(e.target.value))
                                        }
                                    >
                                        {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(
                                            (rating) => (
                                                <option key={rating} value={rating}>
                                                    {rating} / 10
                                                </option>
                                            )
                                        )}
                                    </select>

                                    <label>Update Review</label>

                                    <textarea
                                        value={editComment}
                                        onChange={(e) =>
                                            setEditComment(e.target.value)
                                        }
                                        maxLength={1000}
                                        rows={4}
                                    />

                                    <button
                                        type="submit"
                                        disabled={reviewSubmitting}
                                    >
                                        {reviewSubmitting
                                            ? "Saving..."
                                            : "Save Changes"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setEditingReviewId(null)}
                                    >
                                        Cancel
                                    </button>

                                </form>

                            ) : (

                                <>
                                    <p className="review-rating">
                                        ★ {review.rating} / 10
                                    </p>

                                    <p>{review.comment}</p>

                                    <small>
                                        {review.createdAt
                                            ? new Date(
                                                review.createdAt
                                            ).toLocaleDateString()
                                            : ""}
                                    </small>

                                    {/* SHOW BUTTONS ONLY FOR MY REVIEW */}

                                    {isMyReview && (
                                        <div className="review-actions">

                                            <button
                                                disabled={Boolean(deletingReviewId)}
                                                onClick={() =>
                                                    handleEditClick(review)
                                                }
                                            >
                                                Edit Review
                                            </button>

                                            <button
                                                disabled={Boolean(deletingReviewId)}
                                                onClick={() =>
                                                    handleDeleteReview(review._id)
                                                }
                                            >
                                                {String(deletingReviewId) === String(review._id)
                                                    ? "Deleting..."
                                                    : "Delete Review"}
                                            </button>

                                        </div>
                                    )}
                                </>

                            )}

                        </div>
                    );
                })}

                {/* ==================================
                    AI REVIEW SUMMARY
                ================================== */}

            
{/* ==================================
    AI REVIEW SUMMARY
================================== */}

<section className="ai-summary-section">

    <div className="ai-summary-header">
        <div className="ai-icon">🤖</div>

        <div>
            <span className="ai-label">POWERED BY GEMINI AI</span>
            <h2>AI Review Intelligence</h2>
            <p>
                Discover what the community really thinks about this movie.
            </p>
        </div>
    </div>

    <button
        className="ai-generate-button"
        onClick={handleSummarizeReviews}
        disabled={summaryLoading || reviewLoading || reviews.length === 0}
    >
        {summaryLoading ? (
            <>⏳ Analyzing Reviews...</>
        ) : (
            <>✦ Generate AI Summary</>
        )}
    </button>

    {reviews.length === 0 && !reviewLoading && (
        <p className="ai-empty-message">
            No reviews available. Be the first to share your thoughts!
        </p>
    )}

    {summaryError && (
        <p className="ai-error-message">{summaryError}</p>
    )}

    {aiSummary && (
        <div className="ai-summary-result">

            {/* OVERALL OPINION */}

            <div className="ai-opinion-card">
                <span className="ai-card-label">THE BIG PICTURE</span>
                <h3>Overall Audience Opinion</h3>
                <p>{aiSummary.overallOpinion}</p>
            </div>

            {/* RATING AND SENTIMENT */}

            <div className="ai-stats-grid">

                <div className="ai-stat-card">
                    <span>⭐</span>
                    <h2>{aiSummary.averageRating}<small>/10</small></h2>
                    <p>Average User Rating</p>
                </div>

                <div className="ai-stat-card">
                    <span>💬</span>
                    <h2>{aiSummary.totalReviews}</h2>
                    <p>Reviews Analyzed</p>
                </div>

                <div className="ai-stat-card">
                    <span>🎯</span>
                    <h2 className="ai-sentiment">
                        {aiSummary.overallSentiment}
                    </h2>
                    <p>Audience Sentiment</p>
                </div>

            </div>

            {/* FEEDBACK CARDS */}

            <div className="ai-feedback-grid">

                <div className="ai-feedback-card positive-card">
                    <h3>💚 What Viewers Loved</h3>

                    {aiSummary.positivePoints?.length > 0 ? (
                        <ul>
                            {aiSummary.positivePoints.map((point, index) => (
                                <li key={index}>{point}</li>
                            ))}
                        </ul>
                    ) : (
                        <p>No positive points identified.</p>
                    )}
                </div>

                <div className="ai-feedback-card negative-card">
                    <h3>💔 What Viewers Disliked</h3>

                    {aiSummary.negativePoints?.length > 0 ? (
                        <ul>
                            {aiSummary.negativePoints.map((point, index) => (
                                <li key={index}>{point}</li>
                            ))}
                        </ul>
                    ) : (
                        <p>No negative points identified.</p>
                    )}
                </div>

            </div>

            {/* COMMON THEMES */}

            <div className="ai-themes-card">
                <h3>✦ Common Themes</h3>

                <div className="ai-theme-list">
                    {aiSummary.commonThemes?.map((theme, index) => (
                        <span key={index} className="ai-theme-tag">
                            {theme}
                        </span>
                    ))}
                </div>
            </div>

            <p className="ai-footer">
                ✨ Analysis generated by CineMind AI using Gemini
            </p>

        </div>
    )}

</section>


            </section>

        </div>
    );
}

export default MovieDetails;
