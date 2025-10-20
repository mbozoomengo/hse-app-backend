// File: models/metrics.js
import { connection } from "../src/bd.js";

/**
 * Total d'EPI en stock
 */
export const getTotalEpiInventory = async () => {
  const [rows] = await connection.execute(
    "SELECT COALESCE(SUM(quantite),0) AS total FROM epi"
  );
  return rows[0].total;
};

/**
 * Nombre total d'employés (actifs)
 * (si vous avez un flag is_active, ajouter WHERE is_active = 1)
 */
export const getActiveEmployeesCount = async () => {
  const [rows] = await connection.execute(
    "SELECT COUNT(*) AS count FROM employe"
  );
  return rows[0].count;
};

/**
 * Dates de toutes les distributions
 */
export const getAllDistributionDates = async () => {
  const [rows] = await connection.execute(
    "SELECT date_distribution FROM distribution_epi"
  );
  return rows.map((r) => r.date_distribution);
};

/**
 * Nombre de distributions dont la prochaine échéance est dans les X prochains jours
 */
export const getNearExpirationCount = async (daysAhead = 30) => {
  const [rows] = await connection.execute(
    `SELECT COUNT(*) AS count
     FROM distribution_epi
     WHERE date_prochaine_distribution <= DATE_ADD(CURDATE(), INTERVAL ? DAY)`,
    [daysAhead]
  );
  return rows[0].count;
};

/**
 * Distribution par employé
 */
export const getDistributionsByEmployee = async () => {
  const [rows] = await connection.execute(`
    SELECT e.nom AS employeeName, COUNT(*) AS count
    FROM distribution_epi de
    JOIN employe e ON e.id = de.employe_id
    GROUP BY e.id, e.nom
    ORDER BY count DESC
  `);
  return rows;
};
