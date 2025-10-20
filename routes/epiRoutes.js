// routes/epiRoutes.js
import express from "express";
import {
  getAllEpi,
  createEpi,
  getEpiById,
  updateEpi,
  deleteEpi,
} from "../controllers/epiController.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();
router.use(authenticate);

router.get("/epi", getAllEpi);
router.post("/epi", authenticate, createEpi);
router.get("/epi/:id", getEpiById);
router.patch("/epi/:id", authenticate, updateEpi);
router.delete("/epi/:id", authenticate, deleteEpi);

export default router;
