import { connection } from '../src/bd.js';

export async function insertDistribution(employeId, epiIds, overrideEnabled) {
  const client = await connection.connect();
  const now = new Date();
  const threeMonthsAgo = new Date(now);
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

  try {
    await client.query('BEGIN');

    if (!overrideEnabled) {
      const { rows: existing } = await client.query(
        `SELECT dee.epiIds
         FROM distribution_epi_epi dee
         JOIN distribution_epi de ON dee.distribution_id = de.id
         WHERE de.employe_id = $1
           AND dee.epiIds = ANY($2::int[])
           AND de.date_distribution >= $3`,
        [employeId, epiIds, threeMonthsAgo]
      );
      if (existing.length > 0) {
        throw new Error('Un ou plusieurs EPI ont déjà été distribués à cet employé dans les 3 derniers mois.');
      }
    }

    const nextDate = new Date(now);
    nextDate.setMonth(nextDate.getMonth() + 3);

    const { rows: distRows } = await client.query(
      `INSERT INTO distribution_epi (employe_id, date_distribution, date_prochaine_distribution)
       VALUES ($1, $2, $3) RETURNING id`,
      [employeId, now, nextDate]
    );
    const distributionId = distRows[0].id;

    for (const epiId of epiIds) {
      const { rows } = await client.query('SELECT quantite FROM epi WHERE id = $1', [epiId]);
      const quantite = rows[0]?.quantite ?? 0;
      if (quantite <= 0) throw new Error(`Stock insuffisant pour l'EPI ID: ${epiId}`);

      await client.query('UPDATE epi SET quantite = quantite - 1 WHERE id = $1', [epiId]);
      await client.query(
        'INSERT INTO distribution_epi_epi (distribution_id, epiIds) VALUES ($1, $2)',
        [distributionId, epiId]
      );
    }

    await client.query('COMMIT');
    return { id: distributionId, employeId, epiIds, dateDistribution: now, dateProchaineDistribution: nextDate };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function getAllDistributions() {
  const { rows } = await connection.query(`
    SELECT *
    FROM distribution_epi_epi dee
    JOIN distribution_epi de ON dee.distribution_id = de.id
  `);
  return rows;
}

export async function getDistributionByIdFromDb(id) {
  const { rows } = await connection.query('SELECT * FROM distribution_epi WHERE id = $1', [id]);
  return rows[0];
}

export async function updateDistributionInDb(id, employeId, epiIds) {
  if (!id || !employeId || !epiIds) throw new Error('Paramètres non définis');

  const { rowCount } = await connection.query(
    'UPDATE distribution_epi SET employe_id = $1 WHERE id = $2',
    [employeId, id]
  );

  if (rowCount > 0) {
    await connection.query('DELETE FROM distribution_epi_epi WHERE distribution_id = $1', [id]);

    for (const epiId of epiIds) {
      const { rows } = await connection.query('SELECT quantite FROM epi WHERE id = $1', [epiId]);
      const quantite = rows[0]?.quantite ?? 0;
      if (quantite <= 0) throw new Error(`Stock insuffisant pour l'EPI ID: ${epiId}`);

      await connection.query('UPDATE epi SET quantite = quantite - 1 WHERE id = $1', [epiId]);
      await connection.query(
        'INSERT INTO distribution_epi_epi (distribution_id, epiIds) VALUES ($1, $2)',
        [id, epiId]
      );
    }
    return { id, employeId, epiIds };
  }
  return null;
}

export async function deleteDistributionFromDb(id) {
  if (!id) throw new Error('ID non défini');
  await connection.query('DELETE FROM distribution_epi_epi WHERE distribution_id = $1', [id]);
  const { rowCount } = await connection.query('DELETE FROM distribution_epi WHERE id = $1', [id]);
  return rowCount > 0;
}
