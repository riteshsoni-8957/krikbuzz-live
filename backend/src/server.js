require("dotenv").config();

const express = require("express");
const cors = require("cors");
const http = require("http");

// Routes
const authRoutes = require("./routes/authRoutes");
const matchRoutes = require("./routes/matchRoutes");

// Middleware
const {
    protect,
    adminOnly
} = require("./middleware/authMiddleware");

// WebSocket
const {
    initializeWebSocket
} = require("./websocket/wsHub");

const app = express();

// CORS
app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:3000"
    })
);

// JSON Middleware
app.use(express.json());

// Health Check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok"
    });
});

// Admin Test
app.get(
    "/api/admin/test",
    protect,
    adminOnly,
    (req, res) => {
        res.status(200).json({
            message: "Welcome Admin!",
            user: req.user
        });
    }
);

// Authentication Routes
app.use("/api/auth", authRoutes);

// Match Routes
app.use("/api/matches", matchRoutes);

// Create HTTP Server
const server = http.createServer(app);

// Initialize WebSocket
initializeWebSocket(server);

// Start Server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Krikbuzz Backend running on port ${PORT}`);
    console.log(`WebSocket available at ws://localhost:${PORT}/ws`);
});
