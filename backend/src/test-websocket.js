
const WebSocket = require("ws");

// Read sequence from terminal argument
const since = process.argv[2] || "0";

const url =
    `ws://localhost:5000/ws?matchId=demo&since=${since}`;

// Connect two clients to the same match
const client1 = new WebSocket(url);
const client2 = new WebSocket(url);

client1.on("open", () => {
    console.log("Client 1 Connected");
});

client2.on("open", () => {
    console.log("Client 2 Connected");
});

client1.on("message", (data) => {
    console.log("Client 1 received:", data.toString());
});

client2.on("message", (data) => {
    console.log("Client 2 received:", data.toString());
});

client1.on("error", (error) => {
    console.log("Client 1 Error:", error.message);
});

client2.on("error", (error) => {
    console.log("Client 2 Error:", error.message);
});

client1.on("close", () => {
    console.log("Client 1 Disconnected");
});

client2.on("close", () => {
    console.log("Client 2 Disconnected");
});
