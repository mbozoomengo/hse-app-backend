// middleware/authenticate.js
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config(); // Charge JWT_SECRET depuis .env

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error(
    "⛔ JWT_SECRET introuvable dans l'environnement (.env). " +
      "Ajoutez par ex. JWT_SECRET=SuperSecretChangeMe puis redémarrez."
  );
  process.exit(1);
}

export default function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token manquant ou mal formaté" });
  }

  const token = authHeader.split(" ")[1];
  try {
    // Vérifie et décode le JWT
    const payload = jwt.verify(token, JWT_SECRET);
    // Attache l'utilisateur à la requête pour les contrôleurs suivants
    req.user = {
      id: payload.id,
      name: payload.name,
    };
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token invalide ou expiré" });
  }
}
