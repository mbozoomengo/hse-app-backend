import { connection } from '../src/bd.js';

export const getAllEpi = async () => {
  try {
    // Sans déstructuration
    const result = await connection.execute('SELECT * FROM epi');
    // Vérifier la structure du résultat et extraire les lignes
    console.log("Structure du résultat de la requête:", result);
    
    // Retourner un tableau vide si le résultat est undefined ou null
    if (!result) return [];
    
    // Si result est un objet avec une propriété qui contient les lignes
    if (Array.isArray(result)) {
      return result[0] || [];  // Si le premier élément contient les lignes
    } else if (result.rows) {
      return result.rows;  // Si result a une propriété rows
    } else {
      // En dernier recours, essayez de trouver un tableau dans result
      for (const key in result) {
        if (Array.isArray(result[key])) {
          return result[key];
        }
      }
      return []; // Si rien ne fonctionne, retournez un tableau vide
    }
  } catch (error) {
    console.error("Erreur lors de la récupération des EPIs:", error);
    return []; // Retourne un tableau vide en cas d'erreur
  }
};

export const getEpiById = async (id) => {
  try {
    const result = await connection.execute('SELECT * FROM epi WHERE id = ?', [id]);
    
    // Traitement similaire à getAllEpi pour extraire la première ligne
    if (!result) return null;
    
    if (Array.isArray(result)) {
      const rows = result[0];
      return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
    } else if (result.rows) {
      const rows = result.rows;
      return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
    }
    
    return null;
  } catch (error) {
    console.error(`Erreur lors de la récupération de l'EPI ${id}:`, error);
    throw error;
  }
};

export const createEpi = async (nom, quantite) => {
  try {
    // Vérifier si un EPI avec ce nom existe déjà
    const checkResult = await connection.execute('SELECT id FROM epi WHERE nom = ?', [nom]);
    
    let exists = false;
    if (Array.isArray(checkResult) && checkResult[0] && Array.isArray(checkResult[0])) {
      exists = checkResult[0].length > 0;
    } else if (checkResult && checkResult.rows && Array.isArray(checkResult.rows)) {
      exists = checkResult.rows.length > 0;
    }
    
    if (exists) {
      throw new Error("Un EPI avec ce nom existe déjà.");
    }

    // Insérer le nouvel EPI
    const insertResult = await connection.execute(
      'INSERT INTO epi (nom, quantite) VALUES (?, ?)', [nom, quantite]
    );
    
    // Extraire l'ID inséré
    let insertId = null;
    if (Array.isArray(insertResult) && insertResult[0] && insertResult[0].insertId) {
      insertId = insertResult[0].insertId;
    } else if (insertResult && insertResult.insertId) {
      insertId = insertResult.insertId;
    }
    
    return { id: insertId, nom, quantite };
  } catch (error) {
    console.error("Erreur lors de la création d'un EPI:", error);
    throw error;
  }
};

export const updateEpi = async (id, nom, quantite) => {
  try {
    await connection.execute(
      'UPDATE epi SET nom = ?, quantite = ? WHERE id = ?', [nom, quantite, id]
    );
    return true;
  } catch (error) {
    console.error(`Erreur lors de la mise à jour de l'EPI ${id}:`, error);
    throw error;
  }
};

export const deleteEpi = async (id) => {
  try {
    await connection.execute('DELETE FROM epi WHERE id = ?', [id]);
    return true;
  } catch (error) {
    console.error(`Erreur lors de la suppression de l'EPI ${id}:`, error);
    throw error;
  }
};