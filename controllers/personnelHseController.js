import * as personnelModel from '../models/personnelHse.js';
import logAction from '../middleware/logAction.js';

// Récupérer tout le personnel HSE
export const getAllPersonnelHse = async (req, res) => {
  try {
    const personnels = await personnelModel.getAllPersonnelHse();
    res.json(personnels);
  } catch (error) {
    console.error("Erreur récupération personnel HSE:", error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// Créer un personnel HSE
export const createPersonnelHse = async (req, res) => {
  const { nom, prenom } = req.body;

  try {
    const newPersonnel = await personnelModel.createPersonnelHse(nom, prenom);

    await logAction({
      actionType: "CREATE",
      tableName: "personnel_hse",
      recordId: newPersonnel.id,
      userId: req.user?.id || null,
      details: req.body
    });

    res.status(201).json({ message: "Personnel HSE ajouté", newPersonnel });
  } catch (error) {
    console.error("Erreur création personnel HSE:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// Récupérer un personnel HSE par ID
export const getPersonnelHseById = async (req, res) => {
  try {
    const person = await personnelModel.getPersonnelHseById(req.params.id);
    person ? res.json(person) : res.status(404).json({ message: "Personnel non trouvé" });
  } catch (error) {
    console.error("Erreur récupération personnel par ID:", error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// Mettre à jour un personnel HSE
export const updatePersonnelHse = async (req, res) => {
  const { nom, prenom } = req.body;

  try {
    const person = await personnelModel.getPersonnelHseById(req.params.id);
    if (!person) return res.status(404).json({ message: "Personnel non trouvé" });

    await personnelModel.updatePersonnelHse(req.params.id, nom || person.nom, prenom || person.prenom);

    await logAction({
      actionType: "UPDATE",
      tableName: "personnel_hse",
      recordId: req.params.id,
      userId: req.user?.id || null,
      details: req.body
    });

    res.json({ message: "Personnel mis à jour" });
  } catch (error) {
    console.error("Erreur mise à jour personnel HSE:", error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// Supprimer un personnel HSE
export const deletePersonnelHse = async (req, res) => {
  try {
    const person = await personnelModel.getPersonnelHseById(req.params.id);
    if (!person)
      return res.status(404).json({ message: "Personnel non trouvé" });

    await personnelModel.deletePersonnelHse(req.params.id);

    await logAction({
      actionType: "DELETE",
      tableName: "personnel_hse",
      recordId: req.params.id,
      userId: req.user?.id || null,
      details: person, // ✅ on log le personnel supprimé
    });

    res.json({ message: "Personnel supprimé" });
  } catch (error) {
    console.error("Erreur suppression personnel HSE:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

