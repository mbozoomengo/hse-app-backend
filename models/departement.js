import { connection } from '../src/bd.js';

export const getAllDepartements = async () => {
  const [rows] = await connection.execute('SELECT * FROM departement');
  return rows;
};

export const getDepartementById = async (id) => {
  const [rows] = await connection.execute('SELECT * FROM departement WHERE id = ?', [id]);
  return rows[0];
};

export const getDepartementByName = async (nom) => {
  const [rows] = await connection.execute(
    'SELECT * FROM departement WHERE nom = ?',
    [nom]
  );
  return rows[0];
};

export const createDepartement = async (nom) => {
  if (!nom || nom.trim() === '') {
    throw new Error('Le nom est obligatoire');
  }

  const existing = await getDepartementByName(nom);
  if (existing) {
    throw new Error('Département déjà existant');
  }

  const [result] = await connection.execute(
    'INSERT INTO departement (nom) VALUES (?)',
    [nom]
  );
  return { id: result.insertId, nom };
};

export const updateDepartement = async (id, nom) => {
  if (!nom || nom.trim() === '') {
    throw new Error('Le nom est obligatoire');
  }

  const existing = await getDepartementById(id);
  if (!existing) {
    throw new Error('Département introuvable');
  }

  const duplicate = await getDepartementByName(nom);
  if (duplicate && duplicate.id !== id) {
    throw new Error('Nom déjà utilisé par un autre département');
  }

  await connection.execute(
    'UPDATE departement SET nom = ? WHERE id = ?',
    [nom, id]
  );
};

export const deleteDepartement = async (id) => {
  const existing = await getDepartementById(id);
  if (!existing) {
    throw new Error('Département introuvable');
  }

  const [rows] = await connection.execute(
    'SELECT COUNT(*) AS count FROM employe WHERE departement_id = ?',
    [id]
  );
  if (rows[0].count > 0) {
    throw new Error('Impossible de supprimer : des employés sont liés à ce département');
  }

  await connection.execute('DELETE FROM departement WHERE id = ?', [id]);
};
