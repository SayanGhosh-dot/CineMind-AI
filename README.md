# 🎬 CineMind AI – AI-Powered Movie Discovery Platform

CineMind AI is a full-stack movie discovery and recommendation platform that uses Generative AI, Retrieval-Augmented Generation (RAG), vector search and graph-based recommendations to help users discover movies based on their interests and preferences.

The platform combines conversational AI with personalized recommendation techniques to provide an intelligent movie discovery experience.

## ✨ Key Features

### 1. AI Movie Recommendations (RAG)
- Natural-language movie recommendations.
- Semantic search using Gemini embeddings.
- Vector similarity search using Qdrant.
- Movie information retrieved from MongoDB.
- AI-generated recommendation explanations using OpenRouter.

### 2. AI Movie Chatbot
- Conversational movie assistant.
- Answers movie-related questions about actors, directors, genres and stories.
- Handles greetings naturally.
- Detects unrelated questions and redirects users to movie-related topics.
- Maintains conversation context.

### 3. Hybrid AI Recommendation Engine
- Combines semantic similarity and graph-based recommendations.
- Uses user preferences, ratings, genres, themes and moods.
- Uses Neo4j to explore relationships between movies, actors, directors and genres.
- Implements weighted recommendation scoring.
- Uses Maximum Marginal Relevance (MMR) to improve recommendation diversity.

### 4. User Management
- User registration and login.
- JWT-based authentication.
- Personalized watchlist.
- Movie reviews and ratings.

### 5. AI Review Summarization
- Generates summaries of user reviews.
- Identifies overall audience sentiment.
- Provides an overview of movie ratings.

### 6. Movie Discovery
- Movie information integrated through TMDB API.
- Movie search and genre filtering.
- Movie details, ratings and posters.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Vector Database | Qdrant |
| Graph Database | Neo4j |
| AI Embeddings | Google Gemini |
| LLM Integration | OpenRouter |
| Authentication | JSON Web Token (JWT) |
| Movie Data | TMDB API |
| Development Tools | Git, GitHub, VS Code |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[React Frontend] --> B[Express Backend]
    B --> C[Authentication - JWT]
    B --> D[MongoDB]
    B --> E[AI Services]

    E --> F[Gemini Embeddings]
    F --> G[Qdrant Vector Database]

    E --> H[Neo4j Graph Database]
    E --> I[OpenRouter LLM]

    B --> J[TMDB API]
    B --> K[Recommendation Engine]

    G --> K
    H --> K
    D --> K
    I --> K

    K --> B
    B --> A
```

## 🧠 Hybrid Recommendation Scoring

The Hybrid AI recommendation engine combines multiple recommendation signals:

| Recommendation Signal | Weight |
|---|---:|
| Semantic Similarity | 45% |
| Graph Similarity | 20% |
| Rating | 10% |
| Genre | 10% |
| Theme | 10% |
| Mood | 5% |

The combined scores are used to rank candidate movies. MMR is then applied to improve recommendation diversity.

## 📂 Project Structure

```text
CineMind-AI/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   └── package.json
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB
- Qdrant account
- Neo4j AuraDB account
- Gemini API key
- OpenRouter API key
- TMDB API key

### 1. Clone the repository

```bash
git clone https://github.com/SayanGhosh-dot/CineMind-AI.git
cd CineMind-AI
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure backend environment variables

Create a `.env` file inside the `backend` directory.

Configure the following variables with your own credentials:

```env
PORT=5000

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret

TMDB_API_KEY=your_tmdb_api_key

GEMINI_API_KEY=your_gemini_api_key

OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=openrouter/free

QDRANT_URL=your_qdrant_url
QDRANT_API_KEY=your_qdrant_api_key

NEO4J_URI=your_neo4j_uri
NEO4J_USERNAME=your_neo4j_username
NEO4J_PASSWORD=your_neo4j_password
```

Make sure your environment variable names match those used in your backend configuration files.

### 4. Start the backend

```bash
npm run dev
```

### 5. Install frontend dependencies

Open another terminal:

```bash
cd frontend
npm install
```

### 6. Start the frontend

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## 🔐 Security

- Environment variables are excluded using `.gitignore`.
- Never commit API keys, database credentials or JWT secrets.
- Use your own credentials when configuring the application.

## 🚀 Future Scope

- Improved recommendation personalization.
- Recommendation feedback analysis.
- Enhanced AI explanation quality.
- Further performance optimization.

## 👨‍💻 Author

**Sayan Ghosh**

B.Tech – Information Technology

GitHub: [SayanGhosh-dot](https://github.com/SayanGhosh-dot)

## 📄 License

This project is developed for educational and portfolio purposes.