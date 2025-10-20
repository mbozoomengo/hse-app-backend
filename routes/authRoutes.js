// routes/authRoutes.js
import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import crypto from "crypto";
import { connection } from "../src/bdAuth.js";
import authenticate from "../middleware/authenticate.js";

dotenv.config(); // charge .env

const router = express.Router();
const REQUEST_TIMEOUT = 30_000;
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error(
    "⛔  JWT_SECRET introuvable dans .env. Ajoutez JWT_SECRET=SuperSecret puis restart."
  );
  process.exit(1);
}

/* ─── Register ───────────────────────────────────────────── */
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res
      .status(400)
      .json({ message: "Tous les champs sont obligatoires" });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    connection.query(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name, email, hashedPassword],
      (err) => {
        if (err) {
          console.error("DB error (register):", err);
          return res.status(500).json({ message: "Erreur d’enregistrement" });
        }
        return res.status(201).json({ message: "Utilisateur créé" });
      }
    );
  } catch (error) {
    console.error("Register route error:", error);
    return res.status(500).json({ message: "Erreur interne" });
  }
});

/* ─── Login ──────────────────────────────────────────────── */
router.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: "Email et mot de passe requis" });

  const timeout = setTimeout(
    () => res.status(408).json({ message: "Requête trop longue" }),
    REQUEST_TIMEOUT
  );

  connection.query(
    "SELECT * FROM users WHERE email = ?",
    [email],
    async (err, results) => {
      clearTimeout(timeout);
      if (err) {
        console.error("DB error (login):", err);
        return res.status(500).json({ message: "Erreur de connexion" });
      }
      if (results.length === 0)
        return res.status(404).json({ message: "Utilisateur non trouvé" });

      const user = results[0];
      try {
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch)
          return res.status(401).json({ message: "Identifiants invalides" });

        const token = jwt.sign({ id: user.id, name: user.name }, JWT_SECRET, {
          expiresIn: "8h",
        });

        // ─── Audit log LOGIN ─────────────────────
        connection.query(
          `INSERT INTO audit_logs
             (user_id, action_type, table_name, record_id, details)
           VALUES (?, 'LOGIN', 'users', ?, ?)`,
          [user.id, user.id, JSON.stringify({ email, ip: req.ip })],
          (auditErr) => {
            if (auditErr) console.error("Audit LOGIN error:", auditErr);
            // on renvoie la réponse principale
            return res.status(200).json({
              message: "Connexion réussie",
              userId: user.id,
              name: user.name,
              token,
              role: user.role,
            });
          }
        );
      } catch (error) {
        console.error("Password compare error:", error);
        return res.status(500).json({ message: "Erreur d’authentification" });
      }
    }
  );
});

/* ─── Logout (stateless) ─────────────────────────────────── */
router.post("/logout", authenticate, (req, res) => {
  const userId = req.user.id;

  // ─── Audit log LOGOUT ────────────────────
  connection.query(
    `INSERT INTO audit_logs
       (user_id, action_type, table_name, record_id)
     VALUES (?, 'LOGOUT', 'users', ?)`,
    [userId, userId],
    (auditErr) => {
      if (auditErr) console.error("Audit LOGOUT error:", auditErr);
      return res.status(200).json({ message: "Déconnexion réussie" });
    }
  );
});

/* ─── CRUD utilisateurs ─────────────────────────────────── */
router.get("/users/:id", (req, res) => {
  const { id } = req.params;
  connection.query(
    "SELECT id, name, email, role FROM users WHERE id = ?",
    [id],
    (err, results) => {
      if (err) return res.status(500).json({ message: "Erreur DB" });
      if (results.length === 0)
        return res.status(404).json({ message: "Utilisateur introuvable" });
      return res.json(results[0]);
    }
  );
});

router.get("/users", (req, res) => {
  connection.query(
    "SELECT id, name, email, role FROM users",
    (err, results) => {
      if (err) {
        console.error("DB error (get all users):", err);
        return res.status(500).json({ message: "Erreur interne" });
      }
      return res.json(results);
    }
  );
});

router.put("/users/:id", (req, res) => {
  const { id } = req.params;
  const { name, email, password } = req.body;
  connection.query(
    "SELECT * FROM users WHERE id = ?",
    [id],
    async (err, rows) => {
      if (err) return res.status(500).json({ message: "Erreur DB" });
      if (rows.length === 0)
        return res.status(404).json({ message: "Utilisateur introuvable" });

      const hashed = password
        ? await bcrypt.hash(password, 10)
        : rows[0].password;
      connection.query(
        "UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?",
        [name, email, hashed, id],
        (err2) => {
          if (err2) return res.status(500).json({ message: "Erreur DB" });
          return res.json({ message: "Utilisateur mis à jour" });
        }
      );
    }
  );
});

router.delete("/users/:id", (req, res) => {
  const { id } = req.params;
  connection.query("DELETE FROM users WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ message: "Erreur DB" });
    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Utilisateur introuvable" });
    return res.json({ message: "Utilisateur supprimé" });
  });
});

/* ─── Invitation codes ──────────────────────────────────── */
router.post("/generate-invitation-code", (req, res) => {
  const code = crypto.randomBytes(16).toString("hex");
  connection.query(
    "INSERT INTO invitation_codes (code) VALUES (?)",
    [code],
    (err) => {
      if (err) {
        console.error("Error generating invitation code:", err);
        return res.status(500).json({ message: "Erreur génération code" });
      }
      return res.json({ message: "Code généré", code });
    }
  );
});

router.post("/validate-invitation-code", (req, res) => {
  const { code } = req.body;
  connection.query(
    "SELECT * FROM invitation_codes WHERE code = ? AND is_used = FALSE",
    [code],
    (err, results) => {
      if (err) {
        console.error("Error validating invitation code:", err);
        return res.status(500).json({ message: "Erreur validation code" });
      }
      if (results.length === 0)
        return res.status(400).json({ message: "Code invalide ou utilisé" });

      connection.query(
        "UPDATE invitation_codes SET is_used = TRUE WHERE code = ?",
        [code],
        (err2) => {
          if (err2) {
            console.error("Error updating invitation code:", err2);
            return res.status(500).json({ message: "Erreur activation code" });
          }
          return res.json({ message: "Code validé" });
        }
      );
    }
  );
});

/* ─── Change password ───────────────────────────────────── */
router.patch("/users/:id/password", authenticate, (req, res) => {
  const { id } = req.params;
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword)
    return res
      .status(400)
      .json({ message: "Ancien et nouveau mot de passe requis" });

  connection.query(
    "SELECT password FROM users WHERE id = ?",
    [id],
    async (err, results) => {
      if (err) return res.status(500).json({ message: "Erreur DB" });
      if (results.length === 0)
        return res.status(404).json({ message: "Utilisateur introuvable" });

      const match = await bcrypt.compare(oldPassword, results[0].password);
      if (!match)
        return res
          .status(401)
          .json({ message: "Ancien mot de passe incorrect" });

      const newHash = await bcrypt.hash(newPassword, 10);
      connection.query(
        "UPDATE users SET password = ? WHERE id = ?",
        [newHash, id],
        (err2) => {
          if (err2) return res.status(500).json({ message: "Erreur DB" });

          // ─── Audit log PASSWORD_CHANGE ───────────
          connection.query(
            `INSERT INTO audit_logs
               (user_id, action_type, table_name, record_id)
             VALUES (?, 'PASSWORD_CHANGE', 'users', ?)`,
            [req.user.id, id],
            (auditErr) => {
              if (auditErr) console.error("Audit PWD_CHANGE error:", auditErr);
              return res.json({ message: "Mot de passe mis à jour 👍" });
            }
          );
        }
      );
    }
  );
});

export default router;
