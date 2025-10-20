// models/employe.js

import { connection } from '../src/bd.js';

// Récupérer tous les employés avec leur département
export const getAllEmployes = async () => {
  const [rows] = await connection.execute(
    'SELECT e.id, e.nom, e.prenom, d.nom AS departementNom FROM employe e LEFT JOIN departement d ON e.departement_id = d.id'
  );
  return rows;
};

// Récupérer un employé par ID
export const getEmployeById = async (id) => {
  const [rows] = await connection.execute(
    'SELECT e.id, e.nom, e.prenom, d.nom AS departementNom FROM employe e LEFT JOIN departement d ON e.departement_id = d.id WHERE e.id = ?',
    [id]
  );
  return rows[0];
};

// Créer un nouvel employé
export const createEmploye = async (nom, prenom, departementId) => {
  const [result] = await connection.execute(
    'INSERT INTO employe (nom, prenom, departement_id) VALUES (?, ?, ?)',
    [nom, prenom, departementId]
  );
  return { id: result.insertId, nom, prenom, departementId };
};

// Mettre à jour un employé
export const updateEmploye = async (id, nom, prenom, departementId) => {
  await connection.execute(
    'UPDATE employe SET nom = ?, prenom = ?, departement_id = ? WHERE id = ?',
    [nom, prenom, departementId, id]
  );
};

// Supprimer un employé
export const deleteEmploye = async (id) => {
  await connection.execute('DELETE FROM employe WHERE id = ?', [id]);
};

// Récupérer tous les employés d'un département
export const getEmployesByDepartement = async (departementId) => {
  const [rows] = await connection.execute(
    'SELECT e.id, e.nom, e.prenom, d.nom AS departementNom FROM employe e LEFT JOIN departement d ON e.departement_id = d.id WHERE e.departement_id = ?',
    [departementId]
  );
  return rows;
};

