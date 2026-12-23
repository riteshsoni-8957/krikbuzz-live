const express = require("express");

const router = express.Router();

const {
    getMatches,
    getMatchBalls
} = require("../controllers/matchController");

const {
    getScoreboard
} = require("../controllers/scoreboardController");

const {
    simulateMatchBalls
} = require("../controllers/ballController");

const {
    protect,
    adminOnly
} = require("../middleware/authMiddleware");

// Get All Matches
router.get("/", getMatches);

// Get Match Balls
router.get("/:id/balls", getMatchBalls);

// Get Match Scoreboard
router.get("/:id/scoreboard", getScoreboard);

// Admin Only Simulation API
router.post(
    "/:id/simulate",
    protect,
    adminOnly,
    simulateMatchBalls
);

module.exports = router;
