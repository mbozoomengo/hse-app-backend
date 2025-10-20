// src/models/formation.js
import { connection } from "../src/bd.js"; // Votre config de connexion MySQL

/**
 * Récupère toutes les formations.
 */
export const getAllFormations = async () => {
  const [rows] = await connection.execute(
    `SELECT * 
       FROM formation`
  );
  return rows;
};

/**
 * Récupère une formation par son ID.
 * @param {number} id
 */
export const getFormationById = async (id) => {
  const [rows] = await connection.execute(
    `SELECT * 
       FROM formation 
      WHERE id = ?`,
    [id]
  );
  return rows[0];
};

/**
 * Crée une nouvelle formation.
 * @param {string} nom
 * @param {string|null} date_debut  — format 'YYYY-MM-DD' ou null
 * @param {string|null} date_fin    — format 'YYYY-MM-DD' ou null
 * @param {string} sujet
 * @param {number|null} formateurId
 */
export const createFormation = async (
  nom,
  date_debut,
  date_fin,
  sujet,
  formateurId
) => {
  const [result] = await connection.execute(
    `INSERT INTO formation 
       (nom, date_debut, date_fin, sujet, formateurId, statut) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [nom, date_debut, date_fin, sujet, formateurId, "Non terminé"]
  );
  return {
    id: result.insertId,
    nom,
    date_debut,
    date_fin,
    sujet,
    formateurId,
    statut: "Non terminé",
  };
};

/**
 * Met à jour une formation existante.
 * @param {number} id
 * @param {string} nom
 * @param {string|null} date_debut
 * @param {string|null} date_fin
 * @param {string} sujet
 * @param {number|null} formateurId
 */
export const updateFormation = async (
  id,
  nom,
  date_debut,
  date_fin,
  sujet,
  formateurId
) => {
  await connection.execute(
    `UPDATE formation 
       SET nom         = ?,
           date_debut  = ?,
           date_fin    = ?,
           sujet       = ?,
           formateurId = ?
     WHERE id = ?`,
    [nom, date_debut, date_fin, sujet, formateurId, id]
  );
};

/**
 * Supprime une formation par son ID.
 * @param {number} id
 */
export const deleteFormation = async (id) => {
  await connection.execute(
    `DELETE FROM formation 
      WHERE id = ?`,
    [id]
  );
};

/**
 * Modifie le statut d'une formation.
 * @param {number} id
 * @param {string} statut
 */
export const updateStatutFormation = async (id, statut) => {
  await connection.execute(
    `UPDATE formation 
       SET statut = ? 
     WHERE id = ?`,
    [statut, id]
  );
};

/**
 * Récupère les formations liées à un département via les séances.
 * @param {string} departement
 */
export const getFormationsByDepartement = async (departement) => {
  const [rows] = await connection.execute(
    `SELECT DISTINCT f.* 
       FROM formation f
       JOIN seance s ON s.formationId = f.id
      WHERE s.departement = ?`,
    [departement]
  );
  return rows;
};

export async function getTopFormationsParticipation() {
  const [rows] = await db.query(`
    SELECT f.id, f.nom,
           SUM(sd.nb_attendus) AS total_attendus,
           SUM(sd.nb_presents) AS total_presents,
           ROUND((SUM(sd.nb_presents) / NULLIF(SUM(sd.nb_attendus), 0)) * 100, 2) AS taux_participation
    FROM formation f
    JOIN seance s ON s.formationId = f.id
    JOIN seance_departement sd ON sd.seance_id = s.id
    GROUP BY f.id, f.nom
    ORDER BY taux_participation DESC
    LIMIT 5
  `);

  return rows;
}

