import { connection } from '../src/bd.js';

export const getAllPersonnelHse = async () => {
  const { rows } = await connection.query('SELECT * FROM personnel_hse');
  return rows;
};

export const getPersonnelHseById = async (id) => {
  const { rows } = await connection.query('SELECT * FROM personnel_hse WHERE id = $1', [id]);
  return rows[0];
};

export const createPersonnelHse = async (nom, prenom) => {
  const { rows } = await connection.query(
    'INSERT INTO personnel_hse (nom, prenom) VALUES ($1, $2) RETURNING id',
    [nom, prenom]
  );
  return { id: rows[0].id, nom, prenom };
};

export const updatePersonnelHse = async (id, nom, prenom) => {
  await connection.query(
    'UPDATE personnel_hse SET nom = $1, prenom = $2 WHERE id = $3',
    [nom, prenom, id]
  );
};

export const deletePersonnelHse = async (id) => {
  await connection.query('DELETE FROM personnel_hse WHERE id = $1', [id]);
};
