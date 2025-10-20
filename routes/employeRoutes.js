// routes/employeRoutes.js
import express from "express";
import {
  getAllEmployes,
  createEmploye,
  getEmployeById,
  updateEmploye,
  deleteEmploye,
} from "../controllers/employeController.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();

router.get("/employes", getAllEmployes);
router.post("/employes", authenticate, createEmploye);
router.get("/employes/:id", getEmployeById);
router.patch("/employes/:id", updateEmploye);
router.delete("/employes/:id", deleteEmploye);

export default router;
