require("dotenv").config();

const { pool } = require("./config/db");

async function testDatabase() {
    try {
        const result = await pool.query(`
            SELECT
                NOW() AS current_time,
                current_database() AS database_name,
                version() AS postgres_version
        `);

        console.log("Neon Database Connected Successfully!");

        console.log("Database:", result.rows[0].database_name);
        console.log("Time:", result.rows[0].current_time);
        console.log("PostgreSQL:", result.rows[0].postgres_version);

    } catch (error) {
        console.error("Database Connection Failed:", error.message);

    } finally {
        await pool.end();
    }
}

testDatabase();
