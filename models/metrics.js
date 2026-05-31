import { connection } from '../src/bd.js';

export const getTotalEpiInventory = async () => {
  const { rows } = await connection.query('SELECT COALESCE(SUM(quantite),0) AS total FROM epi');
  return rows[0].total;
};

export const getActiveEmployeesCount = async () => {
  const { rows } = await connection.query('SELECT COUNT(*) AS count FROM employe');
  return rows[0].count;
};

export const getAllDistributionDates = async () => {
  const { rows } = await connection.query('SELECT date_distribution FROM distribution_epi');
  return rows.map((r) => r.date_distribution);
};

export const getNearExpirationCount = async (daysAhead = 30) => {
  const { rows } = await connection.query(
    `SELECT COUNT(*) AS count FROM distribution_epi
     WHERE date_prochaine_distribution <= CURRENT_DATE + ($1 || ' days')::interval`,
    [daysAhead]
  );
  return rows[0].count;
};

export const getDistributionsByEmployee = async () => {
  const { rows } = await connection.query(`
    SELECT e.nom AS employeeName, COUNT(*) AS count
    FROM distribution_epi de
    JOIN employe e ON e.id = de.employe_id
    GROUP BY e.id, e.nom
    ORDER BY count DESC
  `);
  return rows;
};
