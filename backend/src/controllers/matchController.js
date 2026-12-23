
const { pool } = require("../config/db");

// Get All Matches
const getMatches = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, team1, team2, status, created_at
             FROM matches
             ORDER BY created_at DESC`
        );

        res.status(200).json({
            matches: result.rows
        });

    } catch (error) {
        console.error("Get matches error:", error.message);

        res.status(500).json({
            message: "Failed to fetch matches"
        });
    }
};


// Get Match Balls
const getMatchBalls = async (req, res) => {
    try {
        const { id } = req.params;

        const since = req.query.since === undefined
            ? 0
            : Number(req.query.since);

        if (!Number.isSafeInteger(since) || since < 0) {
            return res.status(400).json({
                message: "Invalid since value"
            });
        }

        const matchResult = await pool.query(
            "SELECT id FROM matches WHERE id = $1",
            [id]
        );

        if (matchResult.rows.length === 0) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const result = await pool.query(
            `SELECT *
             FROM balls
             WHERE match_id = $1 AND seq > $2
             ORDER BY seq ASC`,
            [id, since]
        );

        res.status(200).json({
            balls: result.rows
        });

    } catch (error) {
        console.error("Get match balls error:", error.message);

        res.status(500).json({
            message: "Failed to fetch match balls"
        });
    }
};

module.exports = {
    getMatches,
    getMatchBalls
};
