const { pool } = require("../config/db");

const getScoreboard = async (req, res) => {
    try {
        const { id } = req.params;

        // Check Match
        const matchResult = await pool.query(
            `SELECT id, team1, team2, status
             FROM matches
             WHERE id = $1`,
            [id]
        );

        if (matchResult.rows.length === 0) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        // Calculate Score by Innings
        const result = await pool.query(
            `SELECT
                innings,
                COALESCE(SUM(total_runs), 0) AS total_runs,
                COUNT(*) FILTER (
                    WHERE is_wicket = TRUE
                ) AS wickets,
                COUNT(*) FILTER (
                    WHERE is_legal = TRUE
                ) AS legal_balls
             FROM balls
             WHERE match_id = $1
             GROUP BY innings
             ORDER BY innings ASC`,
            [id]
        );

        const scoreboard = result.rows.map((row) => {
            const runs = Number(row.total_runs);
            const wickets = Number(row.wickets);
            const legalBalls = Number(row.legal_balls);

            const completedOvers = Math.floor(legalBalls / 6);
            const remainingBalls = legalBalls % 6;

            const overs = `${completedOvers}.${remainingBalls}`;

            const runRate = legalBalls === 0
                ? 0
                : Number(
                    (runs / (legalBalls / 6)).toFixed(2)
                );

            return {
                innings: Number(row.innings),
                runs,
                wickets,
                legal_balls: legalBalls,
                overs,
                run_rate: runRate
            };
        });

        return res.status(200).json({
            match: matchResult.rows[0],
            scoreboard
        });

    } catch (error) {
        console.error("Scoreboard error:", error.message);

        return res.status(500).json({
            message: "Failed to fetch scoreboard"
        });
    }
};

module.exports = {
    getScoreboard
};
