const express = require("express");
const router = express.Router();
const db = require("../db");

// GET - Liste de toutes les catégories
router.get("/", (req, res) => {
    const sql = "SELECT * FROM categories";

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.status(200).json(results);
    });
});

// GET - Détail d'une catégorie
router.get("/:id", (req, res) => {
    const { id } = req.params;
    const sql = "SELECT * FROM categories WHERE id = ?";

    db.query(sql, [id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (results.length === 0) {
            return res.status(404).json({ message: "Catégorie introuvable" });
        }

        res.status(200).json(results[0]);
    });
});

// POST - Ajouter une catégorie
router.post("/", (req, res) => {
    const { nom, couleur } = req.body;
    const sql = "INSERT INTO categories (nom, couleur) VALUES (?, ?)";

    db.query(sql, [nom, couleur], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.status(201).json({
            message: "Catégorie ajoutée avec succès",
            id: result.insertId
        });
    });
});

// PUT - Modifier une catégorie
router.put("/:id", (req, res) => {
    const { id } = req.params;
    const { nom, couleur } = req.body;
    const sql = "UPDATE categories SET nom = ?, couleur = ? WHERE id = ?";

    db.query(sql, [nom, couleur, id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Catégorie introuvable" });
        }

        res.status(200).json({ message: "Catégorie modifiée avec succès" });
    });
});

// DELETE - Supprimer une catégorie
router.delete("/:id", (req, res) => {
    const { id } = req.params;
    const sql = "DELETE FROM categories WHERE id = ?";

    db.query(sql, [id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Catégorie introuvable" });
        }

        res.status(200).json({ message: "Catégorie supprimée avec succès" });
    });
});

module.exports = router;


// GET - Détail d'une catégorie
router.get("/:id", (req, res) => {
    const { id } = req.params;
    const sql = "SELECT * FROM categories WHERE id = ?";

    db.query(sql, [id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (results.length === 0) {
            return res.status(404).json({ message: "Catégorie introuvable" });
        }

        res.status(200).json(results[0]);
    });
});

// POST - Ajouter une catégorie
router.post("/", (req, res) => {
    const { nom, couleur } = req.body;
    const sql = "INSERT INTO categories (nom, couleur) VALUES (?, ?)";

    db.query(sql, [nom, couleur], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.status(201).json({
            message: "Catégorie ajoutée avec succès",
            id: result.insertId
        });
    });
});

// PUT - Modifier une catégorie
router.put("/:id", (req, res) => {
    const { id } = req.params;
    const { nom, couleur } = req.body;
    const sql = "UPDATE categories SET nom = ?, couleur = ? WHERE id = ?";

    db.query(sql, [nom, couleur, id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Catégorie introuvable" });
        }

        res.status(200).json({ message: "Catégorie modifiée avec succès" });
    });
});

// DELETE - Supprimer une catégorie
router.delete("/:id", (req, res) => {
    const { id } = req.params;
    const sql = "DELETE FROM categories WHERE id = ?";

    db.query(sql, [id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Catégorie introuvable" });
        }

        res.status(200).json({ message: "Catégorie supprimée avec succès" });
    });
});

module.exports = router;