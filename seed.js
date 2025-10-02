const oracledb = require("oracledb");
const fs = require("fs");

// Initialize Oracle Client for Thick mode
oracledb.initOracleClient({ libDir: "C:\\oracle\\instantclient_19_28" });

// Database configuration
const dbConfig = {
  user: "system",
  password: "a12345",
  connectString: "localhost:1521/XE",
};

async function runSeed() {
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    console.log("Connected to database for seeding...");

    // Read seed.sql
    const seedSQL = fs.readFileSync("./db/seed.sql", "utf8");

    // Split by semicolon and execute each statement
    const statements = seedSQL
      .split(";")
      .map((stmt) => stmt.trim())
      .filter((stmt) => stmt.length > 0);

    for (const statement of statements) {
      if (
        statement.toUpperCase().startsWith("INSERT") ||
        statement.toUpperCase().startsWith("UPDATE") ||
        statement.toUpperCase().startsWith("DELETE")
      ) {
        console.log("Executing:", statement.substring(0, 50) + "...");
        await connection.execute(statement);
      }
    }

    await connection.commit();
    console.log("Seeding completed successfully!");
  } catch (err) {
    console.error("Seeding failed:", err.message);
  } finally {
    if (connection) {
      await connection.close();
    }
  }
}

runSeed();
