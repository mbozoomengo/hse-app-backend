import { connection } from '../src/bd.js';

export const getAllEpi = async () => {
  const { rows } = await connection.query('SELECT * FROM epi');
  return rows;
};

export const getEpiById = async (id) => {
  const { rows } = await connection.query('SELECT * FROM epi WHERE id = $1', [id]);
  return rows[0] || null;
};

export const createEpi = async (nom, quantite) => {
  const check = await connection.query('SELECT id FROM epi WHERE nom = $1', [nom]);
  if (check.rows.length > 0) throw new Error('Un EPI avec ce nom existe déjà.');

  const { rows } = await connection.query(
    'INSERT INTO epi (nom, quantite) VALUES ($1, $2) RETURNING id',
    [nom, quantite]
  );
  return { id: rows[0].id, nom, quantite };
};

export const updateEpi = async (id, nom, quantite) => {
  await connection.query('UPDATE epi SET nom = $1, quantite = $2 WHERE id = $3', [nom, quantite, id]);
  return true;
};

export const deleteEpi = async (id) => {
  await connection.query('DELETE FROM epi WHERE id = $1', [id]);
  return true;
};
