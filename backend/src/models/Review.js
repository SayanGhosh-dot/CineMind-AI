import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        movie: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Movie",
            required: true
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 10
        },

        comment: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        }
    },
    {
        timestamps: true
    }
);

// One review per user for each movie
reviewSchema.index(
    { user: 1, movie: 1 },
    { unique: true }
);

const Review = mongoose.models.Review ||
    mongoose.model("Review", reviewSchema);

export default Review;