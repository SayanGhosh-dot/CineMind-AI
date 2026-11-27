
import neo4j from "neo4j-driver";

const URI = process.env.NEO4J_URI;
const USERNAME = process.env.NEO4J_USERNAME;
const PASSWORD = process.env.NEO4J_PASSWORD;
const DATABASE = process.env.NEO4J_DATABASE || "neo4j";

if (!URI || !USERNAME || !PASSWORD) {
  throw new Error("Neo4j environment variables are missing");
}

const driver = neo4j.driver(
  URI,
  neo4j.auth.basic(USERNAME, PASSWORD)
);

export const connectNeo4j = async () => {
  try {
    await driver.verifyConnectivity();

    console.log("Neo4j connected successfully!");
  } catch (error) {
    console.error("Neo4j connection failed:", error.message);
    throw error;
  }
};

export const getNeo4jSession = () => {
  return driver.session({
    database: DATABASE,
  });
};

export const closeNeo4j = async () => {
  await driver.close();
};

export default driver;
