// model/authModel.js

import express from 'express';
import bcrypt from 'bcrypt';
import { connection } from '../src/bd.js'; // Assurez-vous que la connexion à la base de données est correcte
import crypto from 'crypto'; 
const router = express.Router();

// Register a new user
router.post('/register', async (req, res) => {
    const { name, email, password } = req.body;

    try {
        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert the new user into the database
        const query = 'INSERT INTO users (name, email, password) VALUES (?, ?, ?)';
        connection.query(query, [name, email, hashedPassword], (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ message: 'Error registering user' });
            }
            res.status(201).json({ message: 'User registered successfully' });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error registering user' });
    }
});

// User login
router.post('/login', (req, res) => {
    const { email, password } = req.body;

    const query = 'SELECT * FROM users WHERE email = ?';
    connection.query(query, [email], async (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Error logging in' });
        }

        if (results.length > 0) {
            const user = results[0];

            // Compare the hashed password
            const isMatch = await bcrypt.compare(password, user.password);

            if (isMatch) {
                // Renvoi des données de l'utilisateur, y compris le rôle
                res.status(200).json({
                    message: 'Login successful',
                    userId: user.id,  // Assurez-vous d'inclure l'ID de l'utilisateur
                    name: user.name,  // Nom de l'utilisateur
                    role: user.role,  // Rôle de l'utilisateur
                    token: 'your_jwt_token_here'  // Assurez-vous de générer un token JWT valide ici
                });
            } else {
                res.status(401).json({ message: 'Invalid credentials' });
            }
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    });
}); 



router.post('/logout', (req, res) => {
    // Pour une déconnexion basique, vous pouvez simplement répondre à la déconnexion
    // Le client devra supprimer le token du stockage local (localStorage/sessionStorage)
    res.status(200).json({ message: 'Déconnexion réussie' });
});

// Get user by ID
router.get('/users/:id', (req, res) => {
    const { id } = req.params;

    const query = 'SELECT * FROM users WHERE id = ?';
    connection.query(query, [id], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Error retrieving user' });
        }

        if (results.length > 0) {
            res.status(200).json(results[0]);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    });
});

// Update user by ID
router.put('/users/:id', async (req, res) => {
    const { id } = req.params;
    const { name, email, password } = req.body;

    try {
        let query = 'SELECT * FROM users WHERE id = ?';
        connection.query(query, [id], async (err, results) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ message: 'Error retrieving user' });
            }

            if (results.length > 0) {
                // Hash the new password if it's provided
                const hashedPassword = password ? await bcrypt.hash(password, 10) : results[0].password;

                // Update the user
                query = 'UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?';
                connection.query(query, [name, email, hashedPassword, id], (err, result) => {
                    if (err) {
                        console.error(err);
                        return res.status(500).json({ message: 'Error updating user' });
                    }
                    res.status(200).json({ message: 'User updated successfully' });
                });
            } else {
                res.status(404).json({ message: 'User not found' });
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error updating user' });
    }
});

// Delete user by ID
router.delete('/users/:id', (req, res) => {
    const { id } = req.params;

    const query = 'DELETE FROM users WHERE id = ?';
    connection.query(query, [id], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Error deleting user' });
        }

        if (result.affectedRows > 0) {
            res.status(200).json({ message: 'User deleted successfully' });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    });
});


// Demander la réinitialisation du mot de passe (envoi d'un code de vérification)
router.post('/request-reset', (req, res) => {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }
    
    const query = 'SELECT * FROM users WHERE email = ?';
    
    connection.query(query, [email], (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Error checking email' });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      const user = results[0];
      
      // Générer un code de réinitialisation unique
      const resetCode = crypto.randomBytes(3).toString('hex'); // Génère un code à 6 caractères hexadécimaux
      
      // Stocker ce code dans la base de données (pour validation plus tard)
      const updateQuery = 'UPDATE users SET reset_code = ? WHERE id = ?';
      
      connection.query(updateQuery, [resetCode, user.id], (err) => {
        if (err) {
          return res.status(500).json({ message: 'Error saving reset code' });
        }
        
        // Envoyer le code à l'email de l'utilisateur (simulé ici)
        console.log(`Verification code sent to ${email}: ${resetCode}`);
        
        return res.status(200).json({ message: 'If the email exists, a reset code has been sent.' });
      });
    });
  });
  
  // Vérifier le code de réinitialisation
  router.post('/verify-code', (req, res) => {
    const { email, code } = req.body;
    
    if (!email || !code) {
      return res.status(400).json({ message: 'Email and code are required' });
    }
    
    const query = 'SELECT * FROM users WHERE email = ? AND reset_code = ?';
    
    connection.query(query, [email, code], (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Error verifying code' });
      }
      
      if (results.length === 0) {
        return res.status(400).json({ message: 'Invalid or expired verification code' });
      }
      
      return res.status(200).json({ message: 'Verification code is valid' });
    });
  });
  
  // Réinitialiser le mot de passe
  router.post('/reset-password', async (req, res) => {
    const { email, code, newPassword } = req.body;
    
    if (!email || !code || !newPassword) {
      return res.status(400).json({ message: 'Email, code, and new password are required' });
    }
    
    // Vérifier le code de réinitialisation
    const query = 'SELECT * FROM users WHERE email = ? AND reset_code = ?';
    
    connection.query(query, [email, code], async (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Error verifying code' });
      }
      
      if (results.length === 0) {
        return res.status(400).json({ message: 'Invalid or expired verification code' });
      }
      
      // Hash le nouveau mot de passe
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      
      const updateQuery = 'UPDATE users SET password = ?, reset_code = NULL WHERE email = ?';
      
      connection.query(updateQuery, [hashedPassword, email], (err) => {
        if (err) {
          return res.status(500).json({ message: 'Error resetting password' });
        }
        
        return res.status(200).json({ message: 'Password successfully reset' });
      });
    });
  });
// Enregistrer un nouvel utilisateur après validation du code d'invitation
// Register a new user
router.post('/register', async (req, res) => {
    const { name, email, password, role = 'utilisateur' } = req.body; // Le rôle par défaut est 'utilisateur'

    try {
        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert the new user into the database
        const query = 'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)';
        connection.query(query, [name, email, hashedPassword, role], (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ message: 'Error registering user' });
            }
            res.status(201).json({ message: 'User registered successfully' });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error registering user' });
    }
});


export default router;
