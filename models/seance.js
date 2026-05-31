import { connection } from '../src/bd.js';

export const createSeance = async (formationId, date_seance, commentaires) => {
  const { rows } = await connection.query(
    `INSERT INTO seance (formationId, date_seance, commentaires, nb_attendus, nb_presents, taux_participation, departement)
     VALUES ($1, $2, $3, 0, 0, 0, NULL) RETURNING id`,
    [formationId, date_seance, commentaires]
  );
  return rows[0].id;
};

export const linkSeanceDepartements = async (seanceId, stats) => {
  if (!Array.isArray(stats) || stats.length === 0) return;

  for (const s of stats) {
    await connection.query(
      `INSERT INTO seance_departement (seance_id, departement_id, nb_attendus, nb_presents, taux_participation)
       VALUES ($1, $2, $3, $4, $5)`,
      [seanceId, s.id, s.nb_attendus, s.nb_presents, s.taux.toString()]
    );
  }
};

export const deleteSeanceDepartements = async (seanceId) => {
  await connection.query('DELETE FROM seance_departement WHERE seance_id = $1', [seanceId]);
};

export const updateSeanceGlobalStats = async (seanceId, totalAttendus, totalPresents, tauxGlobal) => {
  await connection.query(
    `UPDATE seance SET nb_attendus = $1, nb_presents = $2, taux_participation = $3 WHERE id = $4`,
    [totalAttendus, totalPresents, tauxGlobal.toString(), seanceId]
  );
};

export const getSeanceById = async (id) => {
  const { rows } = await connection.query('SELECT * FROM seance WHERE id = $1', [id]);
  return rows[0] || null;
};

export const getSeancesByFormation = async (formationId) => {
  const { rows } = await connection.query('SELECT * FROM seance WHERE formationId = $1', [formationId]);
  return rows;
};

export const getStatsBySeance = async (seanceId) => {
  const { rows } = await connection.query(
    `SELECT sd.departement_id, d.nom AS departement_nom,
            sd.nb_attendus, sd.nb_presents, sd.taux_participation
     FROM seance_departement sd
     JOIN departement d ON d.id = sd.departement_id
     WHERE sd.seance_id = $1`,
    [seanceId]
  );
  return rows;
};

export const deleteSeance = async (seanceId) => {
  await connection.query('DELETE FROM employe_seance WHERE seance_id = $1', [seanceId]);
  await connection.query('DELETE FROM seance WHERE id = $1', [seanceId]);
};
