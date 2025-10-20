// routes/departementRoutes.js
import express from "express";
import {
  getAllDepartements,
  createDepartement,
  getDepartementById,
  updateDepartement,
  deleteDepartement,
  getFormationsByDepartement,
} from "../controllers/departementController.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();
// router.use(authenticate);

router.get("/departements", authenticate, getAllDepartements);
router.post("/departements", authenticate, createDepartement);
router.get("/departements/:id", getDepartementById);
router.patch("/departements/:id", authenticate, updateDepartement);
router.delete("/departements/:id", authenticate, deleteDepartement);  
router.get(
  "/departements/:id/formations",
  authenticate,
  getFormationsByDepartement
);

export default router;
