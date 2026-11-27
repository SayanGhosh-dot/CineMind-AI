
import mongoose from "mongoose";

const movieSchema = new mongoose.Schema(
    {
        tmdbId: {
            type: Number,
            required: true,
            unique: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        overview: {
            type: String,
            default: ""
        },

        genres: {
            type: [String],
            default: []
        },

        releaseDate: {
            type: Date
        },

        posterPath: {
            type: String,
            default: ""
        },

        backdropPath: {
            type: String,
            default: ""
        },

        rating: {
            type: Number,
            default: 0
        },

        voteCount: {
            type: Number,
            default: 0
        },

        keywords: {
            type: [String],
            default: []
        },
        isIndexed: {
    type: Boolean,
    default: false
},

indexedAt: {
    type: Date,
    default: null
},
embeddingVersion: {
    type: String,
    default: null
},
    },
    {
        timestamps: true
    }
);

const Movie = mongoose.models.Movie || mongoose.model("Movie", movieSchema);

export default Movie;
