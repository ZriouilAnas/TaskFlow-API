require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");
const { initWebSocket } = require("./websocket");

const app = express();
const PORT = process.env.PORT || 3000;

const tachesRoutes = require("./routes/taches");
const categoriesRoutes = require("./routes/categories");
const authRoutes = require('./routes/auth');

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/taches", tachesRoutes);
app.use("/api/categories", categoriesRoutes);
app.use('/api/auth', authRoutes);


const server = http.createServer(app);
initWebSocket(server);

server.listen(PORT, () => {
    console.log(`Serveur lancé sur http://localhost:${PORT}`);
});
