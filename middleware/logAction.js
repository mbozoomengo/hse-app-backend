// backend/middleware/logAction.js
import { connection } from '../src/bd.js';

async function logAction({ actionType, tableName, recordId, userId, details }) {
  try {
    // Enrichir les détails selon le type d'action et la table
    const enrichedDetails = await enrichDetails(
      actionType,
      tableName,
      recordId,
      details
    );

    await connection.query(
      `INSERT INTO audit_logs (action_type, table_name, record_id, user_id, details) VALUES (?, ?, ?, ?, ?)`,
      [actionType, tableName, recordId, userId, JSON.stringify(enrichedDetails)]
    );
  } catch (err) {
    console.error("Erreur logAction :", err);
  }
}

async function enrichDetails(actionType, tableName, recordId, originalDetails) {
  const enriched = { ...originalDetails };

  try {
    switch (tableName) {
      case "distributions":
        await enrichDistributionDetails(enriched, recordId, actionType);
        break;
      case "epis":
        await enrichEpiDetails(enriched, recordId, actionType);
        break;
      case "employes":
        await enrichEmployeDetails(enriched, recordId, actionType);
        break;
      case "departements":
        await enrichDepartementDetails(enriched, recordId, actionType);
        break;
    }
  } catch (err) {
    console.error(
      `Erreur lors de l'enrichissement des détails pour ${tableName}:`,
      err
    );
  }

  return enriched;
}

async function enrichDistributionDetails(details, recordId, actionType) {
  // Pour les distributions, enrichir avec les noms des EPI et employés
  if (details.epiIds && Array.isArray(details.epiIds)) {
    try {
      const [epiRows] = await connection.execute(
        `SELECT id, nom, quantite FROM epi WHERE id IN (${details.epiIds
          .map(() => "?")
          .join(",")})`,
        details.epiIds
      );

      details.epiDetails = epiRows.map((epi) => ({
        id: epi.id,
        nom: epi.nom,
        quantiteRestante: epi.quantite,
      }));
    } catch (err) {
      console.error("Erreur lors de la récupération des EPI:", err);
    }
  }

  if (details.employeId) {
    try {
      const [empRows] = await connection.execute(
        "SELECT id, nom, prenom FROM employe WHERE id = ?",
        [details.employeId]
      );

      if (empRows.length > 0) {
        details.employeDetails = {
          id: empRows[0].id,
          nom: empRows[0].nom,
          prenom: empRows[0].prenom,
        };
      }
    } catch (err) {
      console.error("Erreur lors de la récupération de l'employé:", err);
    }
  }

  // Pour les actions DELETE et UPDATE, récupérer les détails de la distribution
  if ((actionType === "DELETE" || actionType === "UPDATE") && recordId) {
    try {
      const [distRows] = await connection.execute(
        `SELECT d.id, d.employe_id, d.date_distribution, d.date_prochaine_distribution,
                GROUP_CONCAT(de.epi_id) as epi_ids
         FROM distributions d
         LEFT JOIN distribution_epis de ON d.id = de.distribution_id
         WHERE d.id = ?
         GROUP BY d.id`,
        [recordId]
      );

      if (distRows.length > 0) {
        const dist = distRows[0];
        details.distributionExistante = {
          id: dist.id,
          employe_id: dist.employe_id,
          date_distribution: dist.date_distribution,
          date_prochaine_distribution: dist.date_prochaine_distribution,
          epi_ids: dist.epi_ids
            ? dist.epi_ids.split(",").map((id) => parseInt(id))
            : [],
        };
      }
    } catch (err) {
      console.error("Erreur lors de la récupération de la distribution:", err);
    }
  }
}

async function enrichEpiDetails(details, recordId, actionType) {
  // Pour les EPI, ajouter les informations de stock
  if (actionType === "UPDATE" || actionType === "DELETE") {
    try {
      const [epiRows] = await connection.execute(
        "SELECT id, nom, quantite FROM epi WHERE id = ?",
        [recordId]
      );

      if (epiRows.length > 0) {
        details.epiExistant = {
          id: epiRows[0].id,
          nom: epiRows[0].nom,
          quantiteAvant: epiRows[0].quantite,
        };
      }
    } catch (err) {
      console.error("Erreur lors de la récupération de l'EPI:", err);
    }
  }

  // Ajouter un indicateur de stock critique
  if (details.quantite !== undefined) {
    details.stockCritique = details.quantite < 10;
  }
}

async function enrichEmployeDetails(details, recordId, actionType) {
  // Pour les employés, ajouter les informations du département
  if (details.departementId) {
    try {
      const [deptRows] = await connection.execute(
        "SELECT id, nom FROM departement WHERE id = ?",
        [details.departementId]
      );

      if (deptRows.length > 0) {
        details.departementDetails = {
          id: deptRows[0].id,
          nom: deptRows[0].nom,
        };
      }
    } catch (err) {
      console.error("Erreur lors de la récupération du département:", err);
    }
  }

  // Pour les actions DELETE et UPDATE, récupérer les détails existants
  if ((actionType === "DELETE" || actionType === "UPDATE") && recordId) {
    try {
      const [empRows] = await connection.execute(
        `SELECT e.id, e.nom, e.prenom, e.departement_id, d.nom as departement_nom
         FROM employe e
         LEFT JOIN departement d ON e.departement_id = d.id
         WHERE e.id = ?`,
        [recordId]
      );

      if (empRows.length > 0) {
        details.employeExistant = {
          id: empRows[0].id,
          nom: empRows[0].nom,
          prenom: empRows[0].prenom,
          departement_id: empRows[0].departement_id,
          departement_nom: empRows[0].departement_nom,
        };
      }
    } catch (err) {
      console.error("Erreur lors de la récupération de l'employé:", err);
    }
  }
}

async function enrichDepartementDetails(details, recordId, actionType) {
  // Pour les départements, ajouter le nombre d'employés
  if (actionType === "DELETE" || actionType === "UPDATE") {
    try {
      const [deptRows] = await connection.execute(
        "SELECT id, nom FROM departement WHERE id = ?",
        [recordId]
      );

      if (deptRows.length > 0) {
        details.departementExistant = {
          id: deptRows[0].id,
          nom: deptRows[0].nom,
        };
      }

      // Compter les employés dans ce département
      const [countRows] = await connection.execute(
        "SELECT COUNT(*) as nombre_employes FROM employe WHERE departement_id = ?",
        [recordId]
      );

      details.nombreEmployes = countRows[0].nombre_employes;
    } catch (err) {
      console.error("Erreur lors de la récupération du département:", err);
    }
  }
}

export default logAction;