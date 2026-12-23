require("dotenv").config();

const fs = require("fs");
const path = require("path");

const { pool } = require("./config/db");

async function createTables() {
    try {
        const schemaPath = path.join(
            __dirname,
            "../../database/schema.sql"
        );

        const sql = fs.readFileSync(schemaPath, "utf8");

        await pool.query(sql);

        console.log("Database Schema Created Successfully!");

    } catch (error) {
        console.error("Schema Error:", error.message);

    } finally {
        await pool.end();
    }
}

createTables();
