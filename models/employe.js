import { connection } from '../src/bd.js';

export const getAllEmployes = async () => {
  const { rows } = await connection.query(
    'SELECT e.id, e.nom, e.prenom, d.nom AS departementNom FROM employe e LEFT JOIN departement d ON e.departement_id = d.id'
  );
  return rows;
};

export const getEmployeById = async (id) => {
  const { rows } = await connection.query(
    'SELECT e.id, e.nom, e.prenom, d.nom AS departementNom FROM employe e LEFT JOIN departement d ON e.departement_id = d.id WHERE e.id = $1',
    [id]
  );
  return rows[0];
};

export const createEmploye = async (nom, prenom, departementId) => {
  const { rows } = await connection.query(
    'INSERT INTO employe (nom, prenom, departement_id) VALUES ($1, $2, $3) RETURNING id',
    [nom, prenom, departementId]
  );
  return { id: rows[0].id, nom, prenom, departementId };
};

export const updateEmploye = async (id, nom, prenom, departementId) => {
  await connection.query(
    'UPDATE employe SET nom = $1, prenom = $2, departement_id = $3 WHERE id = $4',
    [nom, prenom, departementId, id]
  );
};

export const deleteEmploye = async (id) => {
  await connection.query('DELETE FROM employe WHERE id = $1', [id]);
};

export const getEmployesByDepartement = async (departementId) => {
  const { rows } = await connection.query(
    'SELECT e.id, e.nom, e.prenom, d.nom AS departementNom FROM employe e LEFT JOIN departement d ON e.departement_id = d.id WHERE e.departement_id = $1',
    [departementId]
  );
  return rows;
};
