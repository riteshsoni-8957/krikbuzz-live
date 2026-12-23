const express = require("express");

const router = express.Router();

const {
    signup,
    login
} = require("../controllers/authController");

const {
    protect
} = require("../middleware/authMiddleware");

router.post("/signup", signup);

router.post("/login", login);

// Current logged-in user
router.get("/me", protect, (req, res) => {
    res.json({
        user: req.user
    });
});

module.exports = router;