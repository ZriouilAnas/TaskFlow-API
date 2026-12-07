require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

const tachesRoutes = require("./routes/taches");
const categoriesRoutes = require("./routes/categories");

app.use(cors());
app.use(express.json());

app.use("/api/taches", tachesRoutes);
app.use("/api/categories", categoriesRoutes);

app.listen(PORT, () => {
    console.log(`Serveur lancé sur http://localhost:${PORT}`);
});
