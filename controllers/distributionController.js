import {
  insertDistribution,
  getAllDistributions as _getAllDistributions,
  getDistributionByIdFromDb,
  updateDistributionInDb,
  deleteDistributionFromDb,
} from "../models/distribution.js";
import { connection } from "../src/bd.js";
import logAction from "../middleware/logAction.js";

export const getAllDistributions = async (req, res) => {
  try {
    const rows = await _getAllDistributions();

    // 1️⃣ Grouper en un seul objet par distribution
    const grouped = rows.reduce((acc, row) => {
      const distId = row.id;
      if (!acc[distId]) {
        acc[distId] = {
          id: distId,
          employe_id: row.employe_id,
          date_distribution: row.date_distribution,
          date_prochaine_distribution: row.date_prochaine_distribution,
          epiIds: [],
        };
      }
      acc[distId].epiIds.push(row.epiIds);
      return acc;
    }, {});

    const distributions = Object.values(grouped);

    // 2️⃣ Pour chaque distribution, charger les noms
    const distributionsWithNames = await Promise.all(
      distributions.map(async (dist) => {
        const idsArray = dist.epiIds;

        const [epiRows] = await connection.execute(
          `SELECT nom FROM epi WHERE id IN (${idsArray
            .map(() => "?")
            .join(",")})`,
          idsArray
        );
        const epiNames = epiRows.map((r) => r.nom).join(", ");

        const [empRows] = await connection.execute(
          "SELECT nom FROM employe WHERE id = ?",
          [dist.employe_id]
        );
        const employeeName = empRows[0]?.nom || null;

        return {
          ...dist,
          epiNames,
          employeeName,
        };
      })
    );

    res.json(distributionsWithNames);
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ message: "Erreur lors de la récupération", error: err.message });
  }
};

export const createDistribution = async (req, res) => {
  const { employeId, epiIds } = req.body;

  try {
    const result = await insertDistribution(employeId, epiIds);
    console.log("Distribution créée:", result);

    // 🔍 Vérifier les EPI sous le seuil critique (fixé à 10)
    const seuilCritique = 10;
    
    // 🚨 CORRECTION : Vérifier le stock APRÈS la distribution
    const [episRestants] = await connection.execute(
      `SELECT id, nom, quantite FROM epi WHERE id IN (${epiIds
        .map(() => "?")
        .join(",")})`,
      epiIds
    );

    console.log("EPI après distribution:", episRestants); // Debug

    const epiCritiques = episRestants.filter(
      (epi) => epi.quantite < seuilCritique
    );

    console.log("EPI critiques détectés:", epiCritiques); // Debug

    // 🧾 Audit log
    await logAction({
      actionType: "CREATE",
      tableName: "distributions",
      recordId: result.id,
      userId: req.user?.id || null,
      details: req.body,
    });

    // ✅ Réponse enrichie avec les alertes
    const response = {
      message: "Distribution enregistrée",
      distribution: result,
      alertesEpiCritiques: epiCritiques,
    };

    console.log("Réponse envoyée:", response); // Debug

    res.status(201).json(response);
  } catch (err) {
    console.error("Erreur dans createDistribution:", err);
    res
      .status(500)
      .json({ message: "Erreur lors de l'enregistrement", error: err.message });
  }
};

export const getDistributionById = async (req, res) => {
  const { id } = req.params;

  try {
    const distribution = await getDistributionByIdFromDb(id);
    if (distribution) {
      res.json(distribution);
    } else {
      res.status(404).json({ message: "Distribution non trouvée" });
    }
  } catch (err) {
    res
      .status(500)
      .json({ message: "Erreur lors de la récupération", error: err.message });
  }
};

export const deleteDistribution = async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: "ID de la distribution manquant" });
  }

  try {
    const distribution = await getDistributionByIdFromDb(id);
    if (!distribution) {
      return res.status(404).json({ message: "Distribution non trouvée" });
    }

    const result = await deleteDistributionFromDb(id);
    if (result) {
      await logAction({
        actionType: "DELETE",
        tableName: "distributions",
        recordId: id,
        userId: req.user?.id || null,
        details: distribution, // ✅ garder les infos EPI/employé
      });

      res.json({ message: "Distribution supprimée" });
    } else {
      res.status(404).json({ message: "Distribution non trouvée" });
    }
  } catch (err) {
    res
      .status(500)
      .json({ message: "Erreur lors de la suppression", error: err.message });
  }
};


export const updateDistribution = async (req, res) => {
  const { id } = req.params;
  const { employeId, epiIds } = req.body;

  if (!employeId || !epiIds) {
    return res.status(400).json({ message: "Paramètres manquants" });
  }

  try {
    const result = await updateDistributionInDb(id, employeId, epiIds);
    if (result) {
      await logAction({
        actionType: "UPDATE",
        tableName: "distributions",
        recordId: id,
        userId: req.user?.id || null,
        details: req.body,
      });

      res.json({ message: "Distribution mise à jour", distribution: result });
    } else {
      res.status(404).json({ message: "Distribution non trouvée" });
    }
  } catch (err) {
    res
      .status(500)
      .json({ message: "Erreur lors de la mise à jour", error: err.message });
  }
};