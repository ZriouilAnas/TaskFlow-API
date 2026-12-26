require("dotenv").config();
const mysql = require("mysql2");

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl_disabled: false,
    allow_public_key_retrieval: true
});

db.connect((err) => {
    if (err) {
        console.error("Erreur de connexion SQL :", err);
        return;
    }

    console.log("Connexion SQL réussie !");
});

module.exports = db;
