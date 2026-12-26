const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const db = require("../db");
const { diffuser } = require("../websocket");
const { verifierToken } = require("../middlewares/auth");

// Toutes les routes ci-dessous exigent un token valide
router.use(verifierToken);

function idValide(valeur) {
    const id = Number(valeur);
    return Number.isInteger(id) && id > 0 ? id : null;
}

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

function versBooleen(valeur) {
    return valeur === true || valeur === 1 || valeur === "1" || valeur === "true" ? 1 : 0;
}

// Vérifie que la tâche existe ET appartient à l'utilisateur connecté
function verifierProprietaire(id, userId, callback) {
    db.query(
        "SELECT id FROM taches WHERE id = ? AND utilisateur_id = ?",
        [id, userId],
        (err, results) => {
            if (err) {
                return callback(err, false);
            }
            callback(null, results.length > 0);
        }
    );
}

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

// GET - Liste des tâches de l'utilisateur connecté
router.get("/", (req, res) => {
    const sql = `
        SELECT
            taches.*,
            categories.nom AS categorie
        FROM taches
        INNER JOIN categories
            ON taches.categorie_id = categories.id
        WHERE taches.utilisateur_id = ?
    `;

    db.query(sql, [req.userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(200).json(results);
    });
});

// GET - Détail d'une tâche de l'utilisateur connecté
router.get("/:id", (req, res) => {
    const id = idValide(req.params.id);
    if (!id) {
        return res.status(400).json({ message: "Identifiant invalide" });
    }

    const sql = "SELECT * FROM taches WHERE id = ? AND utilisateur_id = ?";

    db.query(sql, [id, req.userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (results.length === 0) {
            return res.status(404).json({ message: "Tâche introuvable" });
        }
        res.status(200).json(results[0]);
    });
});

// POST - Ajouter une tâche (le propriétaire vient du token, pas du body)
router.post("/", (req, res) => {
    const { titre, description, terminee, categorie_id, priorite, latitude, longitude, adresse, address } = req.body;

    if (typeof titre !== "string" || !titre.trim()) {
        return res.status(400).json({ message: "Le titre est requis" });
    }

    const categorie = idValide(categorie_id);
    if (!categorie) {
        return res.status(400).json({ message: "Catégorie invalide" });
    }

    const sql = `
        INSERT INTO taches
            (titre, description, terminee, utilisateur_id, categorie_id, priorite, latitude, longitude, address)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            titre.trim(),
            description ?? null,
            versBooleen(terminee),
            req.userId,
            categorie,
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

// PUT - Modifier une tâche (seuls les champs fournis sont mis à jour)
router.put("/:id", (req, res) => {
    const id = idValide(req.params.id);
    if (!id) {
        return res.status(400).json({ message: "Identifiant invalide" });
    }

    const { titre, description, terminee, categorie_id, priorite, latitude, longitude, address } = req.body;

    const champs = [];
    const valeurs = [];
    const ajouter = (colonne, valeur) => {
        champs.push(`${colonne} = ?`);
        valeurs.push(valeur);
    };

    if (titre !== undefined) {
        if (typeof titre !== "string" || !titre.trim()) {
            return res.status(400).json({ message: "Titre invalide" });
        }
        ajouter("titre", titre.trim());
    }
    if (description !== undefined) {
        ajouter("description", description ?? null);
    }
    if (terminee !== undefined) {
        ajouter("terminee", versBooleen(terminee));
    }
    if (categorie_id !== undefined) {
        const categorie = idValide(categorie_id);
        if (!categorie) {
            return res.status(400).json({ message: "Catégorie invalide" });
        }
        ajouter("categorie_id", categorie);
    }
    if (priorite !== undefined) {
        ajouter("priorite", priorite || "normale");
    }
    if (latitude !== undefined) {
        ajouter("latitude", versNombreOuNull(latitude));
    }
    if (longitude !== undefined) {
        ajouter("longitude", versNombreOuNull(longitude));
    }
    if (address !== undefined) {
        ajouter("address", address === "" ? null : address ?? null);
    }

    if (champs.length === 0) {
        return res.status(400).json({ message: "Aucun champ modifiable fourni" });
    }

    const sql = `UPDATE taches SET ${champs.join(", ")} WHERE id = ? AND utilisateur_id = ?`;

    db.query(sql, [...valeurs, id, req.userId], (err, result) => {
        if (err) {
            console.error("Erreur SQL :", err.message);
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Tâche introuvable" });
        }

        diffuserTache(id, "tache_modifiee");

        res.status(200).json({ message: "Tâche modifiée avec succès" });
    });
});

// DELETE - Supprimer une tâche de l'utilisateur connecté
router.delete("/:id", (req, res) => {
    const id = idValide(req.params.id);
    if (!id) {
        return res.status(400).json({ message: "Identifiant invalide" });
    }

    const sql = "DELETE FROM taches WHERE id = ? AND utilisateur_id = ?";

    db.query(sql, [id, req.userId], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Tâche introuvable" });
        }

        diffuser("tache_supprimee", { id });

        res.status(200).json({ message: "Tâche supprimée avec succès" });
    });
});

// POST - Ajouter une photo à une tâche (propriété vérifiée avant l'enregistrement du fichier)
router.post("/:id/photo", (req, res) => {
    const id = idValide(req.params.id);
    if (!id) {
        return res.status(400).json({ message: "Identifiant invalide" });
    }

    verifierProprietaire(id, req.userId, (err, estProprietaire) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!estProprietaire) {
            return res.status(404).json({ message: "Tâche introuvable" });
        }

        upload.single("photo")(req, res, (uploadErr) => {
            if (uploadErr) {
                return res.status(400).json({ error: uploadErr.message });
            }
            if (!req.file) {
                return res.status(400).json({ message: "Aucune image envoyée" });
            }

            const photo_url = `/uploads/${req.file.filename}`;
            const sql = "UPDATE taches SET photo = ? WHERE id = ? AND utilisateur_id = ?";

            db.query(sql, [photo_url, id, req.userId], (dbErr, result) => {
                if (dbErr) {
                    fs.unlink(req.file.path, () => {});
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
});

module.exports = router;
