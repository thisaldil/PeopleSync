
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const database = require("./database");

async function testConnection() {
  try {
    const [rows] = await database.query("SELECT 1 AS connectivity_check");
    if (rows[0]?.connectivity_check !== 1) {
      throw new Error("Unexpected connectivity query result");
    }
    console.log("Supabase PostgreSQL connection successful.");
  } catch (error) {
    console.error("Database connection failed.");
    console.error("Error code:", error.code || "query error");
    process.exitCode = 1;
  } finally {
    await database.close();
  }
}

testConnection();
