const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db");

const SALT_ROUNDS = 10; 
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hash factice : la comparaison prend le même temps même si l'utilisateur n'existe pas
const DUMMY_HASH = bcrypt.hashSync("mot-de-passe-factice", SALT_ROUNDS);

function genererToken(user) {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET manquant dans le fichier .env");
    }

    return jwt.sign({ sub: String(user.id) }, process.env.JWT_SECRET, {
        algorithm: "HS256",
        expiresIn: process.env.JWT_EXPIRES_IN || "1h"
    });
}

function utilisateurPublic(user) {
    return {
        id: user.id,
        email: user.email,
        name: user.nom ?? user.name
    };
}

// POST /api/auth/inscription
router.post("/inscription", (req, res) => {
    const { email, password, name } = req.body;

    if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
        return res.status(400).json({ message: "Email invalide" });
    }

    if (typeof password !== "string" || password.length < 8 || password.length > 72) {
        return res.status(400).json({
            message: "Le mot de passe doit contenir entre 8 et 72 caractères"
        });
    }

    if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "Le nom est requis" });
    }

    const emailNormalise = email.trim().toLowerCase();
    const nom = name.trim();

    bcrypt.hash(password, SALT_ROUNDS, (hashErr, hash) => {
        if (hashErr) {
            console.error(hashErr);
            return res.status(500).json({ error: hashErr.message });
        }

        // La contrainte UNIQUE sur email empêche les doublons, même en cas de requêtes simultanées
        const sql = "INSERT INTO utilisateurs (email, mot_de_passe, nom) VALUES (?, ?, ?)";

        db.query(sql, [emailNormalise, hash, nom], (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({ message: "Email déjà utilisé" });
                }
                console.error(err);
                return res.status(500).json({ error: err.message });
            }

            try {
                const user = { id: result.insertId, email: emailNormalise, nom };
                res.status(201).json({
                    token: genererToken(user),
                    user: utilisateurPublic(user)
                });
            } catch (tokenErr) {
                console.error(tokenErr);
                res.status(500).json({ message: "Erreur serveur" });
            }
        });
    });
});

// POST /api/auth/connexion
router.post("/connexion", (req, res) => {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
        return res.status(400).json({ message: "Email et mot de passe requis" });
    }

    const sql = "SELECT id, email, nom, mot_de_passe FROM utilisateurs WHERE email = ? LIMIT 1";

    db.query(sql, [email.trim().toLowerCase()], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: err.message });
        }

        const user = results[0];
        const hash = user ? user.mot_de_passe : DUMMY_HASH;

        bcrypt.compare(password, hash, (compareErr, valide) => {
            if (compareErr) {
                console.error(compareErr);
                return res.status(500).json({ error: compareErr.message });
            }

            // Même message dans les deux cas pour ne pas révéler si l'email existe
            if (!user || !valide) {
                return res.status(401).json({ message: "Identifiants invalides" });
            }

            try {
                res.status(200).json({
                    token: genererToken(user),
                    user: utilisateurPublic(user)
                });
            } catch (tokenErr) {
                console.error(tokenErr);
                res.status(500).json({ message: "Erreur serveur" });
            }
        });
    });
});

module.exports = router;
