// File: controllers/departementController.js
import * as depModel from '../models/departement.js';
import logAction from '../middleware/logAction.js';
import * as formationModel from '../models/formation.js';
import * as departementModel from '../models/departement.js'; // pour getDepartementById

export const getAllDepartements = async (req, res) => {
  try {
    const deps = await depModel.getAllDepartements();
    
    res.json(deps);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

export const createDepartement = async (req, res) => {
  const { nom } = req.body;
  try {
    const newDep = await depModel.createDepartement(nom);

    await logAction({
      actionType: "CREATE",
      tableName: "departements",
      recordId: newDep.id,
      userId: req.user?.id || null,
      details: req.body
    });

    res.status(201).json({ message: `Département ${nom} ajouté`, newDep });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la création", error: error.message });
  }
};

export const getDepartementById = async (req, res) => {
  try {
    const dep = await depModel.getDepartementById(req.params.id);
    dep ? res.json(dep) : res.status(404).json({ message: "Département non trouvé" });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

export const updateDepartement = async (req, res) => {
  const { nom } = req.body;
  try {
    const dep = await depModel.getDepartementById(req.params.id);
    if (!dep) return res.status(404).json({ message: "Département non trouvé" });

    await depModel.updateDepartement(req.params.id, nom || dep.nom);

    await logAction({
      actionType: "UPDATE",
      tableName: "departements",
      recordId: req.params.id,
      userId: req.user?.id || null,
      details: req.body
    });

    res.json({ message: "Département mis à jour" });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la mise à jour", error: error.message });
  }
};

export const deleteDepartement = async (req, res) => {
  try {
    const dep = await depModel.getDepartementById(req.params.id);
    if (!dep)
      return res.status(404).json({ message: "Département non trouvé" });

    await depModel.deleteDepartement(req.params.id);

    await logAction({
      actionType: "DELETE",
      tableName: "departements",
      recordId: req.params.id,
      userId: req.user?.id || null,
      details: dep,
    });
    

    res.json({ message: "Département supprimé" });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la suppression", error: error.message });
  }
};


export const getFormationsByDepartement = async (req, res) => {
  try {
    const { id } = req.params;
    const departement = await departementModel.getDepartementById(id);
    if (!departement) {
      return res.status(404).json({ message: "Département non trouvé" });
    }
    const formations = await formationModel.getFormationsByDepartement(
      departement.nom
    );
    res.json(formations);
  } catch (error) {
    console.error("Erreur chargement formations par département:", error);
    res.status(500).json({ message: "Erreur serveur" });
  }
};
