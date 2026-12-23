
const { WebSocketServer, WebSocket } = require("ws");
const { pool } = require("../config/db");

let wss;

// Store connected clients by match ID
const matchRooms = new Map();

// Send ball to a connected client
const sendBall = (socket, ball) => {
    if (socket.readyState !== WebSocket.OPEN) {
        return;
    }

    socket.send(
        JSON.stringify({
            type: "ball",
            ...ball
        })
    );
};

// Remove disconnected client from match room
const removeClient = (socket) => {
    const matchId = socket.matchId;

    if (!matchId) return;

    const room = matchRooms.get(matchId);

    if (room) {
        room.delete(socket);

        if (room.size === 0) {
            matchRooms.delete(matchId);
        }
    }

    console.log(`Client disconnected from match ${matchId}`);
};

// Initialize WebSocket server
const initializeWebSocket = (server) => {
    wss = new WebSocketServer({
        server,
        path: "/ws"
    });

    wss.on("connection", async (socket, request) => {

        // Register event listeners immediately
        socket.on("close", () => {
            removeClient(socket);
        });

        socket.on("error", (error) => {
            console.error("WebSocket error:", error.message);
        });

        try {
            // Read query parameters
            const url = new URL(
                request.url,
                "http://localhost"
            );

            const matchId = url.searchParams.get("matchId");
            const sinceParam = url.searchParams.get("since") || "0";

            // Validate match ID
            if (!matchId || matchId.length > 50) {
                socket.close(1008, "Invalid matchId");
                return;
            }

            // Validate sequence number
            if (!/^\d+$/.test(sinceParam)) {
                socket.close(1008, "Invalid since value");
                return;
            }

            const since = BigInt(sinceParam);

            // PostgreSQL BIGINT maximum value
            if (since > 9223372036854775807n) {
                socket.close(1008, "Invalid since value");
                return;
            }

            // Check whether match exists
            const matchResult = await pool.query(
                "SELECT id FROM matches WHERE id = $1",
                [matchId]
            );

            if (socket.readyState !== WebSocket.OPEN) {
                return;
            }

            if (matchResult.rows.length === 0) {
                socket.close(1008, "Match not found");
                return;
            }

            // Prepare client for replay
            socket.matchId = matchId;
            socket.isReplaying = true;
            socket.pendingBalls = [];

            // Create match room if it doesn't exist
            if (!matchRooms.has(matchId)) {
                matchRooms.set(matchId, new Set());
            }

            // Add client to match room
            matchRooms.get(matchId).add(socket);

            // Fetch missed balls from database
            const result = await pool.query(
                `SELECT *
                 FROM balls
                 WHERE match_id = $1
                 AND seq > $2
                 ORDER BY seq ASC`,
                [matchId, since.toString()]
            );

            if (socket.readyState !== WebSocket.OPEN) {
                return;
            }

            let lastSeq = since;

            // Send missed balls in sequence order
            for (const ball of result.rows) {
                if (socket.readyState !== WebSocket.OPEN) {
                    return;
                }

                sendBall(socket, ball);

                lastSeq = BigInt(ball.seq);
            }

            // Sort balls received during replay
            socket.pendingBalls.sort((a, b) => {
                const seqA = BigInt(a.seq);
                const seqB = BigInt(b.seq);

                if (seqA < seqB) return -1;
                if (seqA > seqB) return 1;

                return 0;
            });

            // Send new balls without duplicates
            for (const ball of socket.pendingBalls) {
                if (socket.readyState !== WebSocket.OPEN) {
                    return;
                }

                const currentSeq = BigInt(ball.seq);

                if (currentSeq > lastSeq) {
                    sendBall(socket, ball);

                    lastSeq = currentSeq;
                }
            }

            // Replay completed
            socket.pendingBalls = [];
            socket.isReplaying = false;

            console.log(
                `Client connected to match ${matchId}`
            );

        } catch (error) {
            console.error(
                "WebSocket connection error:",
                error.message
            );

            if (socket.readyState === WebSocket.OPEN) {
                socket.close(1011, "Server error");
            }
        }
    });

    console.log("WebSocket server initialized");
};

// Broadcast new ball to all connected clients
const broadcastBall = (matchId, ball) => {
    const room = matchRooms.get(matchId);

    if (!room) {
        return;
    }

    for (const socket of room) {

        if (socket.readyState !== WebSocket.OPEN) {
            continue;
        }

        // Buffer balls while replay is running
        if (socket.isReplaying) {
            socket.pendingBalls.push(ball);
        } else {
            // Send ball immediately
            sendBall(socket, ball);
        }
    }
};

module.exports = {
    initializeWebSocket,
    broadcastBall
};
