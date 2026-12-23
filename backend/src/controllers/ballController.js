const { simulateBalls: saveBalls } = require("../services/ballService");

const simulateMatchBalls = async (req, res) => {
    try {
        const { id } = req.params;

        const count = Number(req.body?.count ?? 1);
        const innings = Number(req.body?.innings ?? 1);

        if (!Number.isInteger(count) || count < 1 || count > 36) {
            return res.status(400).json({
                message: "Count must be between 1 and 36"
            });
        }

        if (![1, 2].includes(innings)) {
            return res.status(400).json({
                message: "Innings must be 1 or 2"
            });
        }

        const balls = await saveBalls(id, count, innings);

        return res.status(201).json({
            message: "Balls simulated successfully",
            count: balls.length,
            balls
        });

    } catch (error) {
        console.error("Simulation error:", error.message);

        return res.status(error.status || 500).json({
            message: error.status
                ? error.message
                : "Failed to simulate balls"
        });
    }
};

module.exports = {
    simulateMatchBalls
};
