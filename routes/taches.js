const express = require("express");
const router = express.Router();
const db = require("../db");

// GET - Liste de toutes les tâches
router.get("/", (req, res) => {
    const sql = `
  SELECT 
    taches.*,
    categories.nom AS categorie
  FROM taches
  INNER JOIN categories 
    ON taches.categorie_id = categories.id
`;

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.status(200).json(results);
    });
});

// GET - Détail d'une tâche
router.get("/:id", (req, res) => {
    const { id } = req.params;
    const sql = "SELECT * FROM taches WHERE id = ?";

    db.query(sql, [id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (results.length === 0) {
            return res.status(404).json({ message: "Tâche introuvable" });
        }

        res.status(200).json(results[0]);
    });
});

// POST - Ajouter une tâche
router.post("/", (req, res) => {
    const { titre, description, terminee, utilisateur_id, categorie_id, priorite } = req.body;

    const sql = "INSERT INTO taches (titre, description, terminee, utilisateur_id, categorie_id, priorite) VALUES (?, ?, ?, ?, ?, ?)";

    db.query(sql, [titre, description, terminee || 0, utilisateur_id || 1, categorie_id, priorite || "normale"], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.status(201).json({
            message: "Tâche ajoutée avec succès",
            id: result.insertId
        });
    });
});

// PUT - Modifier une tâche
router.put("/:id", (req, res) => {
    const { id } = req.params;
    const { titre, description, terminee, categorie_id, priorite } = req.body;

    const sql = "UPDATE taches SET titre = ?, description = ?, terminee = ?, categorie_id = ?, priorite = ? WHERE id = ?";

    db.query(sql, [titre, description, terminee, categorie_id, priorite, id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Tâche introuvable" });
        }

        res.status(200).json({ message: "Tâche modifiée avec succès" });
    });
});

// DELETE - Supprimer une tâche
router.delete("/:id", (req, res) => {
    const { id } = req.params;
    const sql = "DELETE FROM taches WHERE id = ?";

    db.query(sql, [id], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Tâche introuvable" });
        }

        res.status(200).json({ message: "Tâche supprimée avec succès" });
    });
});

//get categories 
router.get("/categories", (req, res) => {
    const sql = "SELECT * FROM categories";

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.status(200).json(results);
    });
});

module.exports = router;
