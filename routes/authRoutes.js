import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { connection } from '../src/bdAuth.js';
import authenticate from '../middleware/authenticate.js';

dotenv.config();

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('⛔  JWT_SECRET introuvable dans .env.');
  process.exit(1);
}

/* ─── Register ─────────────────────────────────────────────── */
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: 'Tous les champs sont obligatoires' });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    await connection.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3)',
      [name, email, hashedPassword]
    );
    return res.status(201).json({ message: 'Utilisateur créé' });
  } catch (err) {
    console.error('DB error (register):', err);
    return res.status(500).json({ message: 'Erreur d\'enregistrement' });
  }
});

/* ─── Login ─────────────────────────────────────────────────── */
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Email et mot de passe requis' });

  try {
    const { rows } = await connection.query('SELECT * FROM users WHERE email = $1', [email]);
    if (rows.length === 0)
      return res.status(404).json({ message: 'Utilisateur non trouvé' });

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ message: 'Identifiants invalides' });

    const token = jwt.sign({ id: user.id, name: user.name }, JWT_SECRET, { expiresIn: '8h' });

    await connection.query(
      `INSERT INTO audit_logs (user_id, action_type, table_name, record_id, details)
       VALUES ($1, 'LOGIN', 'users', $2, $3)`,
      [user.id, user.id, JSON.stringify({ email, ip: req.ip })]
    ).catch((e) => console.error('Audit LOGIN error:', e));

    return res.status(200).json({ message: 'Connexion réussie', userId: user.id, name: user.name, token, role: user.role });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Erreur de connexion' });
  }
});

/* ─── Logout ────────────────────────────────────────────────── */
router.post('/logout', authenticate, async (req, res) => {
  const userId = req.user.id;
  await connection.query(
    `INSERT INTO audit_logs (user_id, action_type, table_name, record_id) VALUES ($1, 'LOGOUT', 'users', $2)`,
    [userId, userId]
  ).catch((e) => console.error('Audit LOGOUT error:', e));
  return res.status(200).json({ message: 'Déconnexion réussie' });
});

/* ─── CRUD utilisateurs ─────────────────────────────────────── */
router.get('/users/:id', async (req, res) => {
  try {
    const { rows } = await connection.query('SELECT id, name, email, role FROM users WHERE id = $1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Utilisateur introuvable' });
    return res.json(rows[0]);
  } catch (err) {
    return res.status(500).json({ message: 'Erreur DB' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const { rows } = await connection.query('SELECT id, name, email, role FROM users');
    return res.json(rows);
  } catch (err) {
    console.error('DB error (get all users):', err);
    return res.status(500).json({ message: 'Erreur interne' });
  }
});

router.put('/users/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email, password } = req.body;
  try {
    const { rows } = await connection.query('SELECT * FROM users WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Utilisateur introuvable' });

    const hashed = password ? await bcrypt.hash(password, 10) : rows[0].password;
    await connection.query(
      'UPDATE users SET name = $1, email = $2, password = $3 WHERE id = $4',
      [name, email, hashed, id]
    );
    return res.json({ message: 'Utilisateur mis à jour' });
  } catch (err) {
    return res.status(500).json({ message: 'Erreur DB' });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    const { rowCount } = await connection.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ message: 'Utilisateur introuvable' });
    return res.json({ message: 'Utilisateur supprimé' });
  } catch (err) {
    return res.status(500).json({ message: 'Erreur DB' });
  }
});

/* ─── Invitation codes ──────────────────────────────────────── */
router.post('/generate-invitation-code', async (req, res) => {
  const code = crypto.randomBytes(16).toString('hex');
  try {
    await connection.query('INSERT INTO invitation_codes (code) VALUES ($1)', [code]);
    return res.json({ message: 'Code généré', code });
  } catch (err) {
    console.error('Error generating invitation code:', err);
    return res.status(500).json({ message: 'Erreur génération code' });
  }
});

router.post('/validate-invitation-code', async (req, res) => {
  const { code } = req.body;
  try {
    const { rows } = await connection.query(
      'SELECT * FROM invitation_codes WHERE code = $1 AND is_used = FALSE',
      [code]
    );
    if (rows.length === 0)
      return res.status(400).json({ message: 'Code invalide ou utilisé' });

    await connection.query('UPDATE invitation_codes SET is_used = TRUE WHERE code = $1', [code]);
    return res.json({ message: 'Code validé' });
  } catch (err) {
    console.error('Error validating invitation code:', err);
    return res.status(500).json({ message: 'Erreur validation code' });
  }
});

/* ─── Change password ───────────────────────────────────────── */
router.patch('/users/:id/password', authenticate, async (req, res) => {
  const { id } = req.params;
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword)
    return res.status(400).json({ message: 'Ancien et nouveau mot de passe requis' });

  try {
    const { rows } = await connection.query('SELECT password FROM users WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Utilisateur introuvable' });

    const match = await bcrypt.compare(oldPassword, rows[0].password);
    if (!match) return res.status(401).json({ message: 'Ancien mot de passe incorrect' });

    const newHash = await bcrypt.hash(newPassword, 10);
    await connection.query('UPDATE users SET password = $1 WHERE id = $2', [newHash, id]);

    await connection.query(
      `INSERT INTO audit_logs (user_id, action_type, table_name, record_id) VALUES ($1, 'PASSWORD_CHANGE', 'users', $2)`,
      [req.user.id, id]
    ).catch((e) => console.error('Audit PWD_CHANGE error:', e));

    return res.json({ message: 'Mot de passe mis à jour' });
  } catch (err) {
    return res.status(500).json({ message: 'Erreur DB' });
  }
});

export default router;
