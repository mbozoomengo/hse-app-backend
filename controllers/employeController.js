// File: controllers/employeController.js
import * as employeModel from '../models/employe.js';
import * as departementModel from '../models/departement.js';
import logAction from '../middleware/logAction.js';

// Récupérer tous les employés
export const getAllEmployes = async (req, res) => {
  try {
    const { departement_id } = req.query;
    let employes;
    if (departement_id) {
      employes = await employeModel.getEmployesByDepartement(departement_id);
    } else {
      employes = await employeModel.getAllEmployes();
    }
    res.json(employes);
  } catch (error) {
    console.error("Erreur lors de la récupération des employés:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};


// Créer un nouvel employé
export const createEmploye = async (req, res) => {
  const { nom, prenom, departementId } = req.body;

  try {
    const dept = await departementModel.getDepartementById(departementId);
    if (!dept) return res.status(400).json({ message: "Département non trouvé" });

    const newEmploye = await employeModel.createEmploye(nom, prenom, dept.id);

    await logAction({
      actionType: "CREATE",
      tableName: "employes",
      recordId: newEmploye.id,
      userId: req.user?.id || null,
      details: req.body
    });

    res.status(201).json({ message: "Employé créé", newEmploye });
  } catch (error) {
    console.error("Erreur lors de la création de l'employé:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// Récupérer un employé par ID
export const getEmployeById = async (req, res) => {
  try {
    const employe = await employeModel.getEmployeById(req.params.id);
    employe ? res.json(employe) : res.status(404).json({ message: "Employé non trouvé" });
  } catch (error) {
    console.error("Erreur lors de la récupération de l'employé par ID:", error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// Mettre à jour un employé
export const updateEmploye = async (req, res) => {
  const { nom, prenom, departementId } = req.body;

  try {
    const dept = await departementModel.getDepartementById(departementId);
    if (!dept) return res.status(400).json({ message: "Département invalide" });

    await employeModel.updateEmploye(req.params.id, nom, prenom, dept.id);

    await logAction({
      actionType: "UPDATE",
      tableName: "employes",
      recordId: req.params.id,
      userId: req.user?.id || null,
      details: req.body
    });

    res.json({ message: "Employé mis à jour" });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de l'employé:", error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// Supprimer un employé
export const deleteEmploye = async (req, res) => {
  try {
    const employe = await employeModel.getEmployeById(req.params.id);
    if (!employe)
      return res.status(404).json({ message: "Employé non trouvé" });

    await employeModel.deleteEmploye(req.params.id);

    await logAction({
      actionType: "DELETE",
      tableName: "employes",
      recordId: req.params.id,
      userId: req.user?.id || null,
      details: employe, // 🟢 On garde l'info ici
    });


    res.json({ message: "Employé supprimé" });
  } catch (error) {
    console.error("Erreur lors de la suppression de l'employé:", error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};
