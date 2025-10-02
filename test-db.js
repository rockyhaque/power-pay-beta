const oracledb = require("oracledb");

// Initialize Oracle Client for Thick mode (required for Oracle 11g)
oracledb.initOracleClient({ libDir: "C:\\oracle\\instantclient_19_28" });

// Database configuration
const dbConfig = {
  user: "system",
  password: "a12345",
  connectString: "localhost:1521/XE",
};

async function testConnection() {
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    console.log("Database connection successful!");
    const result = await connection.execute("SELECT 1 FROM dual");
    console.log("Test query result:", result.rows);
  } catch (err) {
    console.error("Database connection failed:", err.message);
  } finally {
    if (connection) {
      await connection.close();
    }
  }
}

testConnection();
