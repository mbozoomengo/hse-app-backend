import express from "express";
import { connection } from "../src/bd.js";


const router = express.Router();

router.get("/audit-logs", async (req, res) => {
  try {
    const [rows] = await connection.query(`
      SELECT
        al.id,
        al.action_type,
        al.table_name,
        al.record_id,
        al.user_id,
        u.name    AS userName,
        al.timestamp,
        al.details
      FROM audit_logs AS al
      LEFT JOIN users      AS u ON al.user_id = u.id
      ORDER BY al.timestamp DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error("Erreur get audit logs :", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Récupérer les logs d'un utilisateur spécifique
router.get("/audit-logs/user/:userId", async (req, res) => {
  const { userId } = req.params;
  try {
    const [rows] = await connection.query(`
      SELECT
        al.id,
        al.action_type,
        al.table_name,
        al.record_id,
        al.user_id,
        u.name    AS userName,
        al.timestamp,
        al.details
      FROM audit_logs AS al
      LEFT JOIN users AS u ON al.user_id = u.id
      WHERE al.user_id = ?
      ORDER BY al.timestamp DESC
    `, [userId]);
    res.json(rows);
  } catch (err) {
    console.error("Erreur get logs par user:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});



export default router;
