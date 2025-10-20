import { connection } from "../src/bd.js";

/**
 * Crée une séance minimale (sans stats) et renvoie son insertId.
 */
export const createSeance = async (formationId, date_seance, commentaires) => {
  const [result] = await connection.execute(
    `INSERT INTO seance
       (formationId, date_seance, commentaires, nb_attendus, nb_presents, taux_participation, departement)
     VALUES (?, ?, ?, 0, 0, 0, NULL)`,
    [formationId, date_seance, commentaires]
  );
  return result.insertId;
};

/**
 * Insère en bloc les statistiques par département dans seance_departement.
 * @param {number} seanceId
 * @param {Array<{ id: number, nb_attendus: number, nb_presents: number, taux: string }>} stats
 */
export const linkSeanceDepartements = async (seanceId, stats) => {
  if (!Array.isArray(stats) || stats.length === 0) return;

  const rows = stats.map((s) => [
    seanceId,
    s.id, // departement_id
    s.nb_attendus,
    s.nb_presents,
    s.taux.toString(),
  ]);

  await connection.query(
    `INSERT INTO seance_departement
       (seance_id, departement_id, nb_attendus, nb_presents, taux_participation)
     VALUES ?`,
    [rows]
  );
};

/**
 * Supprime toutes les lignes liées à une séance dans seance_departement.
 * @param {number} seanceId
 */
export const deleteSeanceDepartements = async (seanceId) => {
  await connection.execute(
    `DELETE FROM seance_departement WHERE seance_id = ?`,
    [seanceId]
  );
};

/**
 * Met à jour la ligne globale dans seance (totaux et taux global).
 * @param {number} seanceId
 * @param {number} totalAttendus
 * @param {number} totalPresents
 * @param {string} tauxGlobal
 */
export const updateSeanceGlobalStats = async (
  seanceId,
  totalAttendus,
  totalPresents,
  tauxGlobal
) => {
  await connection.execute(
    `UPDATE seance
       SET nb_attendus       = ?,
           nb_presents       = ?,
           taux_participation = ?
     WHERE id = ?`,
    [totalAttendus, totalPresents, tauxGlobal.toString(), seanceId]
  );
};

/**
 * Récupère une séance par son ID (table seance).
 * @param {number} id
 * @returns {Promise<object|null>}
 */
export const getSeanceById = async (id) => {
  const [rows] = await connection.execute(`SELECT * FROM seance WHERE id = ?`, [
    id,
  ]);
  return rows[0] || null;
};

/**
 * Récupère toutes les séances d’une formation (table seance).
 * @param {number} formationId
 * @returns {Promise<Array>}
 */
export const getSeancesByFormation = async (formationId) => {
  const [rows] = await connection.execute(
    `SELECT * FROM seance WHERE formationId = ?`,
    [formationId]
  );
  return rows;
};

/**
 * Récupère pour une séance donnée toutes les stats par département,
 * avec le nom du département (JOIN departement).
 * @param {number} seanceId
 * @returns {Promise<Array<{
 *   departement_id: number,
 *   departement_nom: string,
 *   nb_attendus: number,
 *   nb_presents: number,
 *   taux_participation: string
 * }>>}
 */
export const getStatsBySeance = async (seanceId) => {
  const [rows] = await connection.execute(
    `SELECT 
       sd.departement_id,
       d.nom AS departement_nom,
       sd.nb_attendus,
       sd.nb_presents,
       sd.taux_participation
     FROM seance_departement sd
     JOIN departement d
       ON d.id = sd.departement_id
    WHERE sd.seance_id = ?`,
    [seanceId]
  );
  return rows;
};

/**
 * Supprime la séance elle-même (et, via ON DELETE CASCADE,
 * supprime dans seance_departement automatiquement).
 * On supprime d’abord employe_seance pour éviter tout problème de contrainte.
 * @param {number} seanceId
 */
export const deleteSeance = async (seanceId) => {
  await connection.execute(`DELETE FROM employe_seance WHERE seance_id = ?`, [
    seanceId,
  ]);
  await connection.execute(`DELETE FROM seance WHERE id = ?`, [seanceId]);
};
