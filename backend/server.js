
import dotenv from "dotenv";

dotenv.config();

const { default: app } = await import("./src/app.js");
const { default: connectDB } = await import("./src/config/db.js");
const { connectNeo4j } = await import("./src/config/neo4j.js");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        // Connect MongoDB
        await connectDB();

        // Connect Neo4j
        await connectNeo4j();

        // Start Express server
        app.listen(PORT, () => {
            console.log(`CineMind AI server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
