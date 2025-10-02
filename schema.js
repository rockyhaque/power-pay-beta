require("dotenv").config();
const oracledb = require("oracledb");
const fs = require("fs");

// Initialize Oracle Client for Thick mode
oracledb.initOracleClient({ libDir: "C:\\oracle\\instantclient_19_28" });

 // Database configuration
const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectString: process.env.DB_CONNECT_STRING,
};

async function runSchema() {
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    console.log("Connected to database for schema creation...");

    // Read schema.sql
    const schemaSQL = fs.readFileSync("./db/schema.sql", "utf8");

    // Split by / and execute each statement (Oracle uses / as separator)
    const statements = schemaSQL
      .split("/")
      .map((stmt) => stmt.trim())
      .filter((stmt) => stmt.length > 0 && !stmt.startsWith("--"));

    for (const statement of statements) {
      if (statement.length > 0) {
        console.log("Executing:", statement.substring(0, 50) + "...");
        await connection.execute(statement);
      }
    }

    await connection.commit();
    console.log("Schema creation completed successfully!");
  } catch (err) {
    console.error("Schema creation failed:", err.message);
  } finally {
    if (connection) {
      await connection.close();
    }
  }
}

runSchema();
