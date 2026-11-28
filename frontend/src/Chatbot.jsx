
import { useState, useRef, useEffect } from "react";
import "./Chatbot.css";

// Render basic Markdown formatting from Gemini

function formatInlineMarkdown(text) {
    const parts = text.split(/(\*\*.*?\*\*|\*[^*]+\*)/g);

    return parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
            return <strong key={index}>{part.slice(2, -2)}</strong>;
        }

        if (part.startsWith("*") && part.endsWith("*")) {
            return <em key={index}>{part.slice(1, -1)}</em>;
        }

        return part;
    });
}

function formatAIText(content = "") {
    return content.split("\n").map((line, index) => {
        const trimmed = line.trim();

        if (!trimmed) {
            return <div className="chat-text-space" key={index} />;
        }

        // Numbered list: 1. Hope
        const numberedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);

        if (numberedMatch) {
            return (
                <div className="chat-response-list-item" key={index}>
                    <span className="chat-list-number">
                        {numberedMatch[1]}.
                    </span>
                    <span>
                        {formatInlineMarkdown(numberedMatch[2])}
                    </span>
                </div>
            );
        }

        // Bullet list: - Hope
        const bulletMatch = trimmed.match(/^[-*]\s+(.*)$/);

        if (bulletMatch) {
            return (
                <div className="chat-response-list-item" key={index}>
                    <span className="chat-list-number">•</span>
                    <span>
                        {formatInlineMarkdown(bulletMatch[1])}
                    </span>
                </div>
            );
        }

        // Headings
        const headingMatch = trimmed.match(/^#{1,3}\s+(.*)$/);

        if (headingMatch) {
            return (
                <h4 className="chat-response-heading" key={index}>
                    {formatInlineMarkdown(headingMatch[1])}
                </h4>
            );
        }

        return (
            <p className="chat-response-paragraph" key={index}>
                {formatInlineMarkdown(trimmed)}
            </p>
        );
    });
}


const initialMessages = [
    {
        role: "assistant",
        content: "Hello! I'm CineMind AI. 🎬\n\nTell me what kind of movie you're looking for, and I'll help you discover something amazing!"
    }
];

function Chatbot({ onBack, onMovieClick }) {
    const [messages, setMessages] = useState(() => {
        try {
            const saved = sessionStorage.getItem("cinemind-chat");
            return saved ? JSON.parse(saved) : initialMessages;
        } catch {
            return initialMessages;
        }
    });

    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    useEffect(() => {
        sessionStorage.setItem("cinemind-chat", JSON.stringify(messages));
    }, [messages]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages, loading]);

    const sendMessage = async (e) => {
        e.preventDefault();

        const message = input.trim();

        if (!message || loading) return;

        const token = localStorage.getItem("token");

        if (!token) {
            alert("Please log in to use CineMind AI Chatbot.");
            return;
        }

        const updatedMessages = [
            ...messages,
            { role: "user", content: message }
        ];

        setMessages(updatedMessages);
        setInput("");
        setLoading(true);

        try {
            const history = updatedMessages
                .slice(0, -1)
                .map(({ role, content }) => ({ role, content }));

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/ai/chat`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ message, history })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to get AI response");
            }

            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: data.answer,
                    relevantMovies: data.relevantMovies || []
                }
            ]);
        } catch (error) {
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: error.message || "Something went wrong. Please try again."
                }
            ]);
        } finally {
            setLoading(false);
        }
    };

    const clearChat = () => {
        setMessages([
            {
                role: "assistant",
                content: "Chat cleared! What movie would you like to discover? 🎬"
            }
        ]);
        setInput("");
    };

    return (
        <div className="chatbot-page">
            <div className="chatbot-container">

                <header className="chatbot-header">
                    <div className="chatbot-brand">
                        <div className="chatbot-logo">🎬</div>
                        <div>
                            <h2>CineMind AI</h2>
                            <span>Movie Discovery Assistant</span>
                        </div>
                    </div>

                    <div className="chatbot-header-actions">
                        <button
                            className="clear-chat-btn"
                            onClick={clearChat}
                            disabled={loading}
                        >
                            Clear Chat
                        </button>

                        {onBack && (
                            <button className="chat-back-btn" onClick={onBack}>
                                Back
                            </button>
                        )}
                    </div>
                </header>

                <main className="chatbot-messages">
                    {messages.map((msg, index) => (
                        <div
                            className={`chat-message ${msg.role}`}
                            key={index}
                        >
                            <div className="chat-avatar">
                                {msg.role === "assistant" ? "🎬" : "👤"}
                            </div>

                            <div className="chat-message-content">
                                <div className="chat-bubble">
                                    {msg.role === "assistant"
                                        ? formatAIText(msg.content)
                                        : msg.content}
                                </div>

                                {msg.role === "assistant" &&
                                    msg.relevantMovies?.length > 0 && (
                                        <div className="chat-movie-results">
                                            <h4>Recommended for you</h4>

                                            <div className="chat-movie-grid">
                                                {msg.relevantMovies.map((movie) => (
                                                    <article
                                                        className="chat-movie-card"
                                                        key={movie.tmdbId}
                                                    >
                                                        <div className="chat-movie-poster">
                                                            {movie.posterUrl ? (
                                                                <img
                                                                    src={movie.posterUrl}
                                                                    alt={movie.title}
                                                                    loading="lazy"
                                                                />
                                                            ) : (
                                                                <div className="poster-placeholder">
                                                                    🎬
                                                                </div>
                                                            )}

                                                            <span className="chat-poster-rating">
                                                                ★ {Number(movie.rating || 0).toFixed(1)}
                                                            </span>
                                                        </div>

                                                        <div className="chat-movie-info">
                                                            <h5>{movie.title}</h5>

                                                            <p className="chat-movie-year">
                                                                {movie.releaseDate
                                                                    ? new Date(movie.releaseDate).getFullYear()
                                                                    : "Release date unavailable"}
                                                            </p>

                                                            <div className="chat-movie-genres">
                                                                {(movie.genres || []).slice(0, 2).map((genre) => (
                                                                    <span key={genre}>{genre}</span>
                                                                ))}
                                                            </div>

                                                            <button
                                                                className="view-movie-btn"
                                                                onClick={() => onMovieClick?.(movie.id)}
                                                            >
                                                                View Details →
                                                            </button>
                                                        </div>
                                                    </article>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                            </div>
                        </div>
                    ))}

                    {loading && (
                        <div className="chat-message assistant">
                            <div className="chat-avatar">🎬</div>
                            <div className="chat-bubble typing-indicator">
                                CineMind AI is thinking...
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </main>

                <form className="chatbot-input-area" onSubmit={sendMessage}>
                    <input
                        type="text"
                        placeholder="Ask anything about movies..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        disabled={loading}
                    />

                    <button type="submit" disabled={!input.trim() || loading}>
                        {loading ? "..." : "Send"}
                    </button>
                </form>

                <p className="chatbot-disclaimer">
                    CineMind AI can make mistakes. Verify movie details before watching.
                </p>
            </div>
        </div>
    );
}

export default Chatbot;
