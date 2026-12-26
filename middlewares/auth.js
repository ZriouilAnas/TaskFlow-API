const jwt = require('jsonwebtoken');

function verifierToken(req, res, next) {
  const entete = req.headers.authorization || '';
  const [schema, token] = entete.split(' ');

  if (schema !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Token manquant' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
    req.userId = Number(payload.sub);
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token invalide ou expiré' });
  }
}

module.exports = { verifierToken };
