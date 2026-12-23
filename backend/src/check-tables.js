require("dotenv").config();

const { pool } = require("./config/db");

async function checkTables() {
    try {
        const result = await pool.query(`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);

        console.log("Krikbuzz Database Tables:");

        result.rows.forEach((row) => {
            console.log("✓", row.table_name);
        });

    } catch (error) {
        console.error("Error:", error.message);

    } finally {
        await pool.end();
    }
}

checkTables();