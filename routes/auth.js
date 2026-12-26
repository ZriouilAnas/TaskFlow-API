// routes/auth.js
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const router = express.Router();

const SALT_ROUNDS = 12;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hash factice : la comparaison prend le même temps même si l'utilisateur n'existe pas
const DUMMY_HASH = bcrypt.hashSync('mot-de-passe-factice', SALT_ROUNDS);

function genererToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET manquant dans le fichier .env');
  }
  return jwt.sign({ sub: String(user.id) }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  });
}

function utilisateurPublic(user) {
  return { id: user.id, email: user.email, name: user.name };
}

// POST /api/inscription
router.post('/inscription', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ message: 'Email invalide' });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
      return res
        .status(400)
        .json({ message: 'Le mot de passe doit contenir entre 8 et 72 caractères' });
    }

    const emailNormalise = email.trim().toLowerCase();
    const nom = typeof name === 'string' && name.trim() ? name.trim() : null;
    const hash = await bcrypt.hash(password, SALT_ROUNDS);

    // La contrainte UNIQUE sur email empêche les doublons, même en cas de requêtes simultanées
    const [result] = await pool.execute(
      'INSERT INTO users (email, password, name) VALUES (?, ?, ?)',
      [emailNormalise, hash, nom]
    );

    const user = { id: result.insertId, email: emailNormalise, name: nom };
    res.status(201).json({ token: genererToken(user), user: utilisateurPublic(user) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email déjà utilisé' });
    }
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// POST /api/connexion
router.post('/connexion', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe requis' });
    }

    const [rows] = await pool.execute(
      'SELECT id, email, name, password FROM users WHERE email = ? LIMIT 1',
      [email.trim().toLowerCase()]
    );
    const user = rows[0];

    const valide = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

    // Même message dans les deux cas pour ne pas révéler si l'email existe
    if (!user || !valide) {
      return res.status(401).json({ message: 'Identifiants invalides' });
    }

    res.json({ token: genererToken(user), user: utilisateurPublic(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
