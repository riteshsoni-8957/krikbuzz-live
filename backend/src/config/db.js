const { Pool } = require("pg");

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

// Database connection error
pool.on("error", (error) => {
    console.error("Unexpected Database Error:", error.message);
});

module.exports = { pool };
