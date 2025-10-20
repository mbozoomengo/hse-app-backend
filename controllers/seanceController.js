// controllers/seanceController.js

import * as seanceModel from "../models/seance.js";
import logAction from "../middleware/logAction.js";
import { connection } from "../src/bd.js";

/**
 * Crée une nouvelle séance (identique à avant).
 */
export const createSeance = async (req, res) => {
  const { id: formationId } = req.params;
  const { date_seance, commentaires, departements } = req.body;

  if (!date_seance) {
    return res.status(400).json({ message: "Date de séance requise." });
  }
  if (new Date(date_seance) > new Date()) {
    return res.status(400).json({
      message: "La date de la séance ne peut pas être dans le futur.",
    });
  }
  if (
    !departements ||
    !Array.isArray(departements) ||
    departements.length === 0
  ) {
    return res
      .status(400)
      .json({ message: "Au moins un département est requis." });
  }

  try {
    // 1) Insérer la séance « globale » (sans stats)
    const seanceId = await seanceModel.createSeance(
      formationId,
      date_seance,
      commentaires || ""
    );

    // 2) Calculer les stats par département
    const statsParDepartement = departements.map((dep) => {
      const nb_attendus = Array.isArray(dep.employes) ? dep.employes.length : 0;
      const nb_presents = Array.isArray(dep.employes)
        ? dep.employes.filter((e) => e.present).length
        : 0;
      const taux =
        nb_attendus > 0
          ? ((nb_presents / nb_attendus) * 100).toFixed(2)
          : "0.00";
      return { id: dep.id, nb_attendus, nb_presents, taux };
    });

    // 3) Insérer les stats dans seance_departement
    await seanceModel.linkSeanceDepartements(seanceId, statsParDepartement);

    // 4) Insérer les présences dans employe_seance
    const presencesRows = [];
    for (const dep of departements) {
      if (Array.isArray(dep.employes)) {
        dep.employes.forEach((emp) => {
          presencesRows.push([emp.id, seanceId, emp.present ? 1 : 0]);
        });
      }
    }
    if (presencesRows.length > 0) {
      await connection.query(
        "INSERT INTO employe_seance (employe_id, seance_id, present) VALUES ?",
        [presencesRows]
      );
    }

    // 5) Mettre à jour les stats globales dans la table seance
    const totalAttendus = statsParDepartement.reduce(
      (acc, cur) => acc + cur.nb_attendus,
      0
    );
    const totalPresents = statsParDepartement.reduce(
      (acc, cur) => acc + cur.nb_presents,
      0
    );
    const tauxGlobal =
      totalAttendus > 0
        ? ((totalPresents / totalAttendus) * 100).toFixed(2)
        : "0.00";

    await seanceModel.updateSeanceGlobalStats(
      seanceId,
      totalAttendus,
      totalPresents,
      tauxGlobal
    );

    // 6) Logging (audit)
    await logAction({
      actionType: "CREATE",
      tableName: "seance",
      recordId: seanceId,
      userId: req.user?.id || null,
      details: req.body,
    });

    // Réponse { seance, statsParDepartement }
    const seance = await seanceModel.getSeanceById(seanceId);
    const stats = await seanceModel.getStatsBySeance(seanceId);

    return res.status(201).json({
      seance,
      statsParDepartement: stats,
    });
  } catch (err) {
    console.error("Erreur création séance :", err);
    return res
      .status(500)
      .json({ message: "Erreur création séance", error: err.message });
  }
};

/**
 * Met à jour une séance existante AVEC multi-départements.
 */
export const updateSeance = async (req, res) => {
  const { id: formationId, sessionId } = req.params;
  const { date_seance, commentaires, departements } = req.body;

  if (!date_seance) {
    return res.status(400).json({ message: "Date de séance requise." });
  }
  if (new Date(date_seance) > new Date()) {
    return res.status(400).json({
      message: "La date de la séance ne peut pas être dans le futur.",
    });
  }
  if (
    !departements ||
    !Array.isArray(departements) ||
    departements.length === 0
  ) {
    return res
      .status(400)
      .json({ message: "Au moins un département est requis." });
  }

  try {
    // 2) Vérifier que la séance existe et appartient bien à cette formation
    const existingSeance = await seanceModel.getSeanceById(sessionId);
    if (!existingSeance || existingSeance.formationId != formationId) {
      return res
        .status(404)
        .json({ message: "Séance non trouvée pour cette formation." });
    }

    // 3) Supprimer les anciens liens en base pour cette séance
    await seanceModel.deleteSeanceDepartements(sessionId);
    await connection.execute(`DELETE FROM employe_seance WHERE seance_id = ?`, [
      sessionId,
    ]);

    // 4) Recalculer et réinsérer les stats par département
    const statsParDepartement = departements.map((dep) => {
      const nb_attendus = Array.isArray(dep.employes) ? dep.employes.length : 0;
      const nb_presents = Array.isArray(dep.employes)
        ? dep.employes.filter((e) => e.present).length
        : 0;
      const taux =
        nb_attendus > 0
          ? ((nb_presents / nb_attendus) * 100).toFixed(2)
          : "0.00";
      return { id: dep.id, nb_attendus, nb_presents, taux };
    });

    await seanceModel.linkSeanceDepartements(sessionId, statsParDepartement);

    // 5) Réinsérer les présences dans employe_seance
    const presencesRows = [];
    for (const dep of departements) {
      if (Array.isArray(dep.employes)) {
        dep.employes.forEach((emp) => {
          presencesRows.push([emp.id, sessionId, emp.present ? 1 : 0]);
        });
      }
    }
    if (presencesRows.length > 0) {
      await connection.query(
        "INSERT INTO employe_seance (employe_id, seance_id, present) VALUES ?",
        [presencesRows]
      );
    }

    // 6) Mettre à jour les colonnes globales dans la table seance
    const totalAttendus = statsParDepartement.reduce(
      (acc, cur) => acc + cur.nb_attendus,
      0
    );
    const totalPresents = statsParDepartement.reduce(
      (acc, cur) => acc + cur.nb_presents,
      0
    );
    const tauxGlobal =
      totalAttendus > 0
        ? ((totalPresents / totalAttendus) * 100).toFixed(2)
        : "0.00";

    await seanceModel.updateSeanceGlobalStats(
      sessionId,
      totalAttendus,
      totalPresents,
      tauxGlobal
    );

    // 7) Mettre à jour la date et les commentaires dans la table seance
    await connection.execute(
      `UPDATE seance
         SET date_seance = ?, commentaires = ?
       WHERE id = ?`,
      [date_seance, commentaires || "", sessionId]
    );

    // 8) Logging (audit)
    await logAction({
      actionType: "UPDATE",
      tableName: "seance",
      recordId: sessionId,
      userId: req.user?.id || null,
      details: req.body,
    });

    // Renvoi { seance, statsParDepartement }
    const seance = await seanceModel.getSeanceById(sessionId);
    const stats = await seanceModel.getStatsBySeance(sessionId);

    return res.json({
      seance,
      statsParDepartement: stats,
    });
  } catch (err) {
    console.error("Erreur mise à jour séance :", err);
    return res
      .status(500)
      .json({ message: "Erreur mise à jour séance", error: err.message });
  }
};

/**
 * Récupère toutes les séances d’une formation.
 */
export const getSeances = async (req, res) => {
  const { id: formationId } = req.params;
  try {
    const seances = await seanceModel.getSeancesByFormation(formationId);
    const resultats = await Promise.all(
      seances.map(async (s) => {
        const stats = await seanceModel.getStatsBySeance(s.id);
        return { seance: s, statsParDepartement: stats };
      })
    );
    return res.json(resultats);
  } catch (err) {
    console.error("Erreur récupération séances :", err);
    return res
      .status(500)
      .json({ message: "Erreur récupération séances", error: err.message });
  }
};

/**
 * Récupère une séance précise pour une formation donnée.
 */
export const getSeanceById = async (req, res) => {
  const { formationId, sessionId } = req.params;
  try {
    const seance = await seanceModel.getSeanceById(sessionId);
    if (!seance || seance.formationId != formationId) {
      return res
        .status(404)
        .json({ message: "Séance non trouvée pour cette formation." });
    }
    const stats = await seanceModel.getStatsBySeance(sessionId);
    return res.json({ seance, statsParDepartement: stats });
  } catch (err) {
    console.error("Erreur récupération séance :", err);
    return res
      .status(500)
      .json({ message: "Erreur serveur", error: err.message });
  }
};

/**
 * Supprime une séance.
 */
export const deleteSeance = async (req, res) => {
  const { formationId, sessionId } = req.params;
  try {
    const seance = await seanceModel.getSeanceById(sessionId);
    if (!seance || seance.formationId != formationId) {
      return res
        .status(404)
        .json({ message: "Séance non trouvée pour cette formation." });
    }

    await seanceModel.deleteSeance(sessionId);

    await logAction({
      actionType: "DELETE",
      tableName: "seance",
      recordId: sessionId,
      userId: req.user?.id || null,
      details: seance, // ✅ on garde les infos de la séance
    });

    return res.json({ message: "Séance supprimée avec succès." });
  } catch (err) {
    console.error("Erreur suppression séance :", err);
    return res
      .status(500)
      .json({ message: "Erreur suppression séance", error: err.message });
  }
};


/**
 * Nouvelle route : récupère pour une séance donnée la liste de tous les employés
 * avec leur statut présent/absent et leur département.
 */
export const getPresenceForSeance = async (req, res) => {
  const { sessionId } = req.params;

  try {
    // 1) Vérifier que la séance existe
    const [seanceRows] = await connection.execute(
      "SELECT id FROM seance WHERE id = ?",
      [sessionId]
    );
    if (seanceRows.length === 0) {
      return res.status(404).json({ message: "Séance non trouvée." });
    }

    // 2) Requête SQL corrigée : on ne sélectionne plus e.poste (colonne inexistante)
    const [rows] = await connection.execute(
      `SELECT 
         e.id            AS employe_id,
         e.nom           AS nom,
         e.prenom        AS prenom,
         d.id            AS departement_id,
         d.nom           AS departement_nom,
         es.present      AS present
       FROM employe_seance es
       JOIN employe e 
         ON e.id = es.employe_id
       LEFT JOIN departement d 
         ON d.id = e.departement_id
       WHERE es.seance_id = ?`,
      [sessionId]
    );

    // 3) Retourner le tableau d’objets
    return res.json(rows);
  } catch (err) {
    console.error("Erreur récupération présence par séance :", err);
    return res
      .status(500)
      .json({ message: "Erreur serveur", error: err.message });
  }
};

export const getTopSeancesParticipation = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        s.id,
        s.date_seance,
        f.nom AS formation_nom,
        SUM(sd.nb_attendus) AS total_attendus,
        SUM(sd.nb_presents) AS total_presents,
        ROUND((SUM(sd.nb_presents) / NULLIF(SUM(sd.nb_attendus), 0)) * 100, 2) AS taux_participation
      FROM seance s
      JOIN formation f ON s.formationId = f.id
      JOIN seance_departement sd ON sd.seance_id = s.id
      GROUP BY s.id, s.date_seance, f.nom
      ORDER BY taux_participation DESC
      LIMIT 5
    `);

    res.json(rows);
  } catch (err) {
    console.error("Erreur top séances participation:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};
