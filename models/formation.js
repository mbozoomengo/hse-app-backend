import { connection } from '../src/bd.js';

export const getAllFormations = async () => {
  const { rows } = await connection.query('SELECT * FROM formation');
  return rows;
};

export const getFormationById = async (id) => {
  const { rows } = await connection.query('SELECT * FROM formation WHERE id = $1', [id]);
  return rows[0];
};

export const createFormation = async (nom, date_debut, date_fin, sujet, formateurId) => {
  const { rows } = await connection.query(
    `INSERT INTO formation (nom, date_debut, date_fin, sujet, formateurId, statut)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [nom, date_debut, date_fin, sujet, formateurId, 'Non terminé']
  );
  return { id: rows[0].id, nom, date_debut, date_fin, sujet, formateurId, statut: 'Non terminé' };
};

export const updateFormation = async (id, nom, date_debut, date_fin, sujet, formateurId) => {
  await connection.query(
    `UPDATE formation SET nom = $1, date_debut = $2, date_fin = $3, sujet = $4, formateurId = $5 WHERE id = $6`,
    [nom, date_debut, date_fin, sujet, formateurId, id]
  );
};

export const deleteFormation = async (id) => {
  await connection.query('DELETE FROM formation WHERE id = $1', [id]);
};

export const updateStatutFormation = async (id, statut) => {
  await connection.query('UPDATE formation SET statut = $1 WHERE id = $2', [statut, id]);
};

export const getFormationsByDepartement = async (departement) => {
  const { rows } = await connection.query(
    `SELECT DISTINCT f.* FROM formation f
     JOIN seance s ON s.formationId = f.id
     WHERE s.departement = $1`,
    [departement]
  );
  return rows;
};

export const getTopFormationsParticipation = async () => {
  const { rows } = await connection.query(`
    SELECT f.id, f.nom,
           SUM(sd.nb_attendus) AS total_attendus,
           SUM(sd.nb_presents) AS total_presents,
           ROUND((SUM(sd.nb_presents)::numeric / NULLIF(SUM(sd.nb_attendus), 0)) * 100, 2) AS taux_participation
    FROM formation f
    JOIN seance s ON s.formationId = f.id
    JOIN seance_departement sd ON sd.seance_id = s.id
    GROUP BY f.id, f.nom
    ORDER BY taux_participation DESC
    LIMIT 5
  `);
  return rows;
};
