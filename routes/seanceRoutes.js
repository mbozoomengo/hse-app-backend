import express from "express";
import {
  createSeance,
  getSeances,
  updateSeance,
  deleteSeance,
  getPresenceForSeance,
  getSeanceById,
  getTopSeancesParticipation
} from "../controllers/seanceController.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();
router.use(authenticate);

router.post("/formations/:id/seances", createSeance);
router.get("/formations/:id/seances", getSeances);

// AJOUT pour modifier une séance
router.patch("/formations/:id/seances/:sessionId", updateSeance);

// AJOUT pour supprimer une séance
router.delete("/formations/:formationId/seances/:sessionId", deleteSeance);

// router.get("/seances/:sessionId/presences", getPresenceForSeance);

router.get("/formations/:formationId/seances/:sessionId", getSeanceById);;

router.get("/seances/:sessionId/presences", getPresenceForSeance);

router.get("/seances/top-participation", getTopSeancesParticipation);

export default router;
