import { connection } from '../src/bd.js';

// Récupérer tout le personnel HSE
export const getAllPersonnelHse = async () => {
  const [rows] = await connection.execute('SELECT * FROM personnel_hse');
  return rows;
};

// Récupérer un personnel HSE par ID
export const getPersonnelHseById = async (id) => {
  const [rows] = await connection.execute('SELECT * FROM personnel_hse WHERE id = ?', [id]);
  return rows[0];
};

// Créer un personnel HSE
export const createPersonnelHse = async (nom, prenom) => {
  const [result] = await connection.execute(
    'INSERT INTO personnel_hse (nom, prenom) VALUES (?, ?)',
    [nom, prenom]
  );
  return { id: result.insertId, nom, prenom };
};

// Mettre à jour un personnel HSE
export const updatePersonnelHse = async (id, nom, prenom) => {
  await connection.execute(
    'UPDATE personnel_hse SET nom = ?, prenom = ? WHERE id = ?',
    [nom, prenom, id]
  );
};

// Supprimer un personnel HSE
export const deletePersonnelHse = async (id) => {
  await connection.execute('DELETE FROM personnel_hse WHERE id = ?', [id]);
};
