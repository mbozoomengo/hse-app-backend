import { connection } from '../src/bd.js';

// Insère une nouvelle distribution
export async function insertDistribution(employeId, epiIds, overrideEnabled) {
  const now = new Date();
  const threeMonthsAgo = new Date(now);
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

  // Démarre une transaction
  await connection.beginTransaction();

  try {
    // Si la dérogation n'est pas activée, vérifie les 3 derniers mois
    if (!overrideEnabled) {
      const [existing] = await connection.execute(
        `
        SELECT dee.epiIds 
        FROM distribution_epi_epi dee 
        JOIN distribution_epi de ON dee.distribution_id = de.id 
        WHERE de.employe_id = ? 
          AND FIND_IN_SET(dee.epiIds, ?) 
          AND de.date_distribution >= ?
        `,
        [employeId, epiIds.join(","), threeMonthsAgo]
      );

      if (existing.length > 0) {
        throw new Error(
          "Un ou plusieurs EPI ont déjà été distribués à cet employé dans les 3 derniers mois."
        );
      }
    }

    // Insertion de la distribution dans la table principale
    const [result] = await connection.execute(
      `INSERT INTO distribution_epi (employe_id, date_distribution, date_prochaine_distribution) VALUES (?, ?, ?)`,
      [employeId, now, new Date(now.setMonth(now.getMonth() + 3))]
    );
    const distributionId = result.insertId;

    // Mise à jour des stocks et insertion dans la table de distribution_epi_epi
    for (const epiId of epiIds) {
      const [rows] = await connection.execute(
        "SELECT quantite FROM epi WHERE id = ?",
        [epiId]
      );
      const quantite = rows[0]?.quantite ?? 0;

      if (quantite <= 0) {
        throw new Error(`Stock insuffisant pour l'EPI ID: ${epiId}`);
      }

      await connection.execute(
        "UPDATE epi SET quantite = quantite - 1 WHERE id = ?",
        [epiId]
      );
      await connection.execute(
        `INSERT INTO distribution_epi_epi (distribution_id, epiIds) VALUES (?, ?)`,
        [distributionId, epiId]
      );
    }

    // Commit de la transaction
    await connection.commit();

    return {
      id: distributionId,
      employeId,
      epiIds,
      dateDistribution: now,
      dateProchaineDistribution: new Date(now.setMonth(now.getMonth() + 3)),
    };
  } catch (error) {
    // Rollback en cas d'erreur
    await connection.rollback();
    throw error; // Relancer l'erreur pour qu'elle soit capturée par le gestionnaire d'erreurs du serveur
  }
}



// Récupère toutes les distributions
export async function getAllDistributions() {
  const [rows] = await connection.execute(`
    SELECT * 
    FROM distribution_epi_epi dee
    JOIN distribution_epi de ON dee.distribution_id = de.id
  `);
  return rows;
}

// Récupère une distribution par ID
export async function getDistributionByIdFromDb(id) {
  const [rows] = await connection.execute(
    `SELECT * FROM distribution_epi WHERE id = ?`,
    [id]
  );
  return rows[0];
}

// Met à jour une distribution
export async function updateDistributionInDb(id, employeId, epiIds) {
  if (!id || !employeId || !epiIds) {
    throw new Error("Paramètres non définis");
  }

  const [result] = await connection.execute(
    `UPDATE distribution_epi SET employe_id = ? WHERE id = ?`,
    [employeId, id]
  );

  if (result.affectedRows > 0) {
    // Supprimer les anciens EPI
    await connection.execute(`DELETE FROM distribution_epi_epi WHERE distribution_id = ?`, [id]);

    // Réinsérer les nouveaux EPI avec vérif stock
    for (const epiId of epiIds) {
      const [rows] = await connection.execute('SELECT quantite FROM epi WHERE id = ?', [epiId]);
      const quantite = rows[0]?.quantite ?? 0;

      if (quantite <= 0) {
        throw new Error(`Stock insuffisant pour l'EPI ID: ${epiId}`);
      }

      await connection.execute('UPDATE epi SET quantite = quantite - 1 WHERE id = ?', [epiId]);

      await connection.execute(
        `INSERT INTO distribution_epi_epi (distribution_id, epiIds) VALUES (?, ?)`,
        [id, epiId]
      );
    }

    return { id, employeId, epiIds };
  }

  return null;
}

// Supprime une distribution par ID
export async function deleteDistributionFromDb(id) {
  if (!id) throw new Error("ID non défini");

  await connection.execute(`DELETE FROM distribution_epi_epi WHERE distribution_id = ?`, [id]);
  const [deleteResult] = await connection.execute(`DELETE FROM distribution_epi WHERE id = ?`, [id]);

  return deleteResult.affectedRows > 0;
}
