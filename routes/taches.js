const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const db = require("../db");
const { diffuser } = require("../websocket");

function diffuserTache(id, typeEvenement) {
    const sql = `
        SELECT 
            taches.*,
            taches.photo AS photo_url,
            categories.nom AS categorie
        FROM taches
        INNER JOIN categories 
            ON taches.categorie_id = categories.id
        WHERE taches.id = ?
    `;

    db.query(sql, [id], (err, results) => {
        if (err) {
            console.error("Erreur SQL diffusion tâche :", err.message);
            return;
        }
        if (results.length > 0) {
            diffuser(typeEvenement, results[0]);
        }
    });
}

const uploadsDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname) || ".jpg";
        cb(null, `tache_${req.params.id}_${Date.now()}${ext}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype && file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Seules les images sont autorisées"));
        }
    }
});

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

function versNombreOuNull(valeur) {
    if (valeur === undefined || valeur === null) {
        return null;
    }
    if (typeof valeur === "string" && valeur.trim() === "") {
        return null;
    }
    const nombre = Number(valeur);
    return Number.isFinite(nombre) ? nombre : null;
}

// POST - Ajouter une tâche
router.post("/", (req, res) => {
    const { titre, description, terminee, utilisateur_id, categorie_id, priorite, latitude, longitude, adresse, address } = req.body;

    const sql = "INSERT INTO taches (titre, description, terminee, utilisateur_id, categorie_id, priorite, latitude, longitude, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

    db.query(
        sql,
        [
            titre,
            description,
            terminee || 0,
            utilisateur_id || 1,
            categorie_id,
            priorite || "normale",
            versNombreOuNull(latitude),
            versNombreOuNull(longitude),
            adresse ?? address ?? null
        ],
        (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            diffuserTache(result.insertId, "tache_creee");

            res.status(201).json({
                message: "Tâche ajoutée avec succès",
                id: result.insertId
            });
        }
    );
});

// PUT - Modifier une tâche
router.put("/:id", (req, res) => {
    const { id } = req.params;
    const { titre, description, terminee, categorie_id, priorite, latitude, longitude, address , photo } = req.body;

    const sql = "UPDATE taches SET titre = ?, description = ?, terminee = ?, categorie_id = ?, priorite = ?, latitude = ?, longitude = ?, address = ?, photo = ? WHERE id = ?";

    const lat = versNombreOuNull(latitude);
    const lon = versNombreOuNull(longitude);
    const adresseNormalisee = address === "" ? null : (address ?? null);
    const photoNormalisee = photo === "" ? null : (photo ?? null);

    db.query(sql, [titre, description, terminee, categorie_id, priorite, lat, lon, adresseNormalisee, photoNormalisee, id], (err, result) => {
        if (err) {
            console.log(req.body);
            console.error("Erreur SQL :", err);
            return res.status(500).json({ error: err.message });
            
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Tâche introuvable" });
        }

        diffuserTache(id, "tache_modifiee");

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

        diffuser("tache_supprimee", { id: Number(id) });

        res.status(200).json({ message: "Tâche supprimée avec succès" });
    });
});



// POST - Ajouter une photo à une tâche
router.post("/:id/photo", (req, res) => {
    upload.single("photo")(req, res, (err) => {
        if (err) {
            return res.status(400).json({ error: err.message });
        }

        if (!req.file) {
            return res.status(400).json({ message: "Aucune image envoyée" });
        }

        const { id } = req.params;
        const photo_url = `/uploads/${req.file.filename}`;
        const sql = "UPDATE taches SET photo = ? WHERE id = ?";

        db.query(sql, [photo_url, id], (dbErr, result) => {
            if (dbErr) {
                return res.status(500).json({ error: dbErr.message });
            }

            if (result.affectedRows === 0) {
                fs.unlink(req.file.path, () => {});
                return res.status(404).json({ message: "Tâche introuvable" });
            }

            diffuserTache(id, "tache_modifiee");

            res.status(200).json({
                message: "Photo ajoutée avec succès",
                photo_url
            });
        });
    });
});

module.exports = router;
