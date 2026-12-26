const { WebSocketServer, WebSocket } = require("ws");

let wss = null;

function initWebSocket(server) {
    wss = new WebSocketServer({ server });

    wss.on("connection", (ws) => {
        console.log("Client WebSocket connecté");

        ws.on("error", (err) => {
            console.error("Erreur WebSocket client :", err.message);
        });

        ws.on("close", () => {
            console.log("Client WebSocket déconnecté");
        });
    });

    wss.on("error", (err) => {
        console.error("Erreur WebSocketServer :", err.message);
    });

    return wss;
}

function diffuser(type, payload) {
    if (!wss) return;

    const message = JSON.stringify({ type, payload });
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

module.exports = { initWebSocket, diffuser };
