// src/controllers/formationController.js
import * as formationModel from "../models/formation.js";
import * as personnelModel from "../models/personnelHse.js";
import logAction from "../middleware/logAction.js";

/**
 * GET /formations
 */
export const getAllFormations = async (req, res) => {
  try {
    const formations = await formationModel.getAllFormations();
    res.json(formations);
  } catch (error) {
    console.error("Erreur GET all formations :", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

/**
 * GET /formations/:id
 */
export const getFormationById = async (req, res) => {
  try {
    const formation = await formationModel.getFormationById(req.params.id);
    if (!formation) {
      return res.status(404).json({ message: "Formation non trouvée" });
    }
    res.json(formation);
  } catch (error) {
    console.error("Erreur GET formation by id :", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

/**
 * POST /formations
 */
export const createFormation = async (req, res) => {
  const { nom, date_debut, date_fin, sujet, formateurId } = req.body;
  try {
    if (formateurId != null) {
      const formateur = await personnelModel.getPersonnelHseById(formateurId);
      if (!formateur) {
        return res.status(404).json({ message: "Formateur non trouvé" });
      }
    }

    const newFormation = await formationModel.createFormation(
      nom,
      date_debut,
      date_fin,
      sujet,
      formateurId ?? null
    );

    await logAction({
      actionType: "CREATE",
      tableName: "formation",
      recordId: newFormation.id,
      userId: req.user?.id ?? null,
      details: { nom, date_debut, date_fin, sujet, formateurId },
    });

    res
      .status(201)
      .json({ message: "Formation créée", formation: newFormation });
  } catch (error) {
    console.error("Erreur création formation:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

/**
 * PATCH /formations/:id
 */
export const updateFormation = async (req, res) => {
  const { nom, date_debut, date_fin, sujet, formateurId } = req.body;
  const { id } = req.params;
  try {
    if (formateurId != null) {
      const formateur = await personnelModel.getPersonnelHseById(formateurId);
      if (!formateur) {
        return res.status(404).json({ message: "Formateur non trouvé" });
      }
    }

    await formationModel.updateFormation(
      id,
      nom,
      date_debut,
      date_fin,
      sujet,
      formateurId ?? null
    );

    await logAction({
      actionType: "UPDATE",
      tableName: "formation",
      recordId: id,
      userId: req.user?.id ?? null,
      details: { nom, date_debut, date_fin, sujet, formateurId },
    });

    res.json({ message: "Formation mise à jour" });
  } catch (error) {
    console.error("Erreur mise à jour formation:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

/**
 * DELETE /formations/:id
 */
export const deleteFormation = async (req, res) => {
  try {
    const formation = await formationModel.getFormationById(req.params.id);
    if (!formation)
      return res.status(404).json({ message: "Formation non trouvée" });

    await formationModel.deleteFormation(req.params.id);

    await logAction({
      actionType: "DELETE",
      tableName: "formation",
      recordId: req.params.id,
      userId: req.user?.id ?? null,
      details: formation, // ✅ ici on garde les infos
    });

    res.json({ message: "Formation supprimée" });
  } catch (error) {
    console.error("Erreur suppression formation:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};


/**
 * PATCH /formations/:id/terminer
 * Définit le statut à "Terminé"
 */
export const terminerFormation = async (req, res) => {
  const { id } = req.params;
  try {
    await formationModel.updateStatutFormation(id, "Terminé");

    await logAction({
      actionType: "UPDATE",
      tableName: "formation",
      recordId: id,
      userId: req.user?.id ?? null,
      details: req.body,
    });

    res.json({ message: "Formation marquée comme terminée" });
  } catch (error) {
    console.error("Erreur terminer formation:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

export const getFormationStatsParDepartement = async (req, res) => {
  const formationId = req.params.id;
  try {
    const [rows] = await db.query(
      `
      SELECT d.id AS departement_id, d.nom AS departement_nom,
             SUM(s.nb_attendus) AS total_attendus,
             SUM(s.nb_presents) AS total_presents,
             ROUND((SUM(s.nb_presents) / NULLIF(SUM(s.nb_attendus), 0)) * 100, 2) AS taux_participation
      FROM seance s
      JOIN seance_departement sd ON s.id = sd.seance_id
      JOIN departement d ON sd.departement_id = d.id
      WHERE s.formationId = ?
      GROUP BY d.id, d.nom
      `,
      [formationId]
    );
    res.json(rows);
  } catch (error) {
    console.error("Erreur stats formation :", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

/**
 * GET /formations/top-participation
 */
export const getTopFormationsParticipation = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        f.id,
        f.nom,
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

    res.json(rows);
  } catch (error) {
    console.error("Erreur top formations participation:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};




