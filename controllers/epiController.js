// File: controllers/epiController.js
import * as epiModel from "../models/epi.js";
import logAction from "../middleware/logAction.js";

export const getAllEpi = async (req, res) => {
  try {
    const epis = await epiModel.getAllEpi();
    res.json(epis);
  } catch (error) {
    console.error("Erreur dans getAllEpi:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

export const createEpi = async (req, res) => {
  const { nom, quantite } = req.body;

  // Validation des entrées
  if (!nom || nom.trim() === "") {
    return res.status(400).json({ message: "Le nom de l'EPI est requis" });
  }

  if (quantite === undefined || quantite < 0) {
    return res.status(400).json({ message: "Quantité invalide" });
  }

  try {
    const newEpi = await epiModel.createEpi(nom, quantite);

    await logAction({
      actionType: "CREATE",
      tableName: "epis",
      recordId: newEpi.id,
      userId: req.user?.id || null,
      details: req.body,
    });

    res.status(201).json({ message: `EPI ${nom} ajouté`, newEpi });
  } catch (error) {
    console.error("Erreur dans createEpi:", error);
    res
      .status(500)
      .json({ message: "Erreur lors de la création", error: error.message });
  }
};

export const getEpiById = async (req, res) => {
  try {
    const epi = await epiModel.getEpiById(req.params.id);
    epi ? res.json(epi) : res.status(404).json({ message: "EPI non trouvé" });
  } catch (error) {
    console.error(`Erreur dans getEpiById (id=${req.params.id}):`, error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

export const updateEpi = async (req, res) => {
  const { nom, quantite } = req.body;

  // Vérification que l'ID existe
  if (!req.params.id) {
    return res.status(400).json({ message: "ID manquant" });
  }

  // Validation de la quantité si elle est fournie
  if (quantite !== undefined && quantite < 0) {
    return res.status(400).json({ message: "Quantité invalide" });
  }

  try {
    const epi = await epiModel.getEpiById(req.params.id);
    if (!epi) return res.status(404).json({ message: "EPI non trouvé" });

    await epiModel.updateEpi(
      req.params.id,
      nom || epi.nom,
      quantite ?? epi.quantite
    );

    await logAction({
      actionType: "UPDATE",
      tableName: "epis",
      recordId: req.params.id,
      userId: req.user?.id || null,
      details: req.body,
    });

    res.json({ message: "EPI mis à jour" });
  } catch (error) {
    console.error(`Erreur dans updateEpi (id=${req.params.id}):`, error);
    res
      .status(500)
      .json({ message: "Erreur lors de la mise à jour", error: error.message });
  }
};

export const deleteEpi = async (req, res) => {
  try {
    const epi = await epiModel.getEpiById(req.params.id);
    if (!epi) return res.status(404).json({ message: "EPI non trouvé" });

    await epiModel.deleteEpi(req.params.id);

    await logAction({
      actionType: "DELETE",
      tableName: "epis",
      recordId: req.params.id,
      userId: req.user?.id || null,
      details: epi,
    });
    
    

    res.json({ message: "EPI supprimé" });
  } catch (error) {
    console.error(`Erreur dans deleteEpi (id=${req.params.id}):`, error);
    res
      .status(500)
      .json({ message: "Erreur lors de la suppression", error: error.message });
  }
};
