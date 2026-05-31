import { connection } from '../src/bd.js';

export const getAllDepartements = async () => {
  const { rows } = await connection.query('SELECT * FROM departement');
  return rows;
};

export const getDepartementById = async (id) => {
  const { rows } = await connection.query('SELECT * FROM departement WHERE id = $1', [id]);
  return rows[0];
};

export const getDepartementByName = async (nom) => {
  const { rows } = await connection.query('SELECT * FROM departement WHERE nom = $1', [nom]);
  return rows[0];
};

export const createDepartement = async (nom) => {
  if (!nom || nom.trim() === '') throw new Error('Le nom est obligatoire');

  const existing = await getDepartementByName(nom);
  if (existing) throw new Error('Département déjà existant');

  const { rows } = await connection.query(
    'INSERT INTO departement (nom) VALUES ($1) RETURNING id',
    [nom]
  );
  return { id: rows[0].id, nom };
};

export const updateDepartement = async (id, nom) => {
  if (!nom || nom.trim() === '') throw new Error('Le nom est obligatoire');

  const existing = await getDepartementById(id);
  if (!existing) throw new Error('Département introuvable');

  const duplicate = await getDepartementByName(nom);
  if (duplicate && duplicate.id !== parseInt(id)) throw new Error('Nom déjà utilisé par un autre département');

  await connection.query('UPDATE departement SET nom = $1 WHERE id = $2', [nom, id]);
};

export const deleteDepartement = async (id) => {
  const existing = await getDepartementById(id);
  if (!existing) throw new Error('Département introuvable');

  const { rows } = await connection.query(
    'SELECT COUNT(*) AS count FROM employe WHERE departement_id = $1',
    [id]
  );
  if (parseInt(rows[0].count) > 0) {
    throw new Error('Impossible de supprimer : des employés sont liés à ce département');
  }

  await connection.query('DELETE FROM departement WHERE id = $1', [id]);
};
