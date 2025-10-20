// routes/formationRoutes.js
import express from "express";
import {
  getAllFormations,
  createFormation,
  getFormationById,
  deleteFormation,
  updateFormation,
  terminerFormation,
  getFormationStatsParDepartement,
  getTopFormationsParticipation
} from "../controllers/formationController.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();
router.use(authenticate);

router.get("/formations", getAllFormations);
router.post("/formations", authenticate, createFormation);
router.get("/formations/:id", getFormationById);
router.patch("/formations/:id", updateFormation);
router.delete("/formations/:id", deleteFormation);
router.patch("/formations/:id/terminer", terminerFormation);
router.get("/formations/:id/stats", getFormationStatsParDepartement);
router.get("/formations/top-participation", getTopFormationsParticipation);


export default router;
