// routes/personnelHseRoutes.js
import express from "express";
import {
  getAllPersonnelHse,
  createPersonnelHse,
  getPersonnelHseById,
  deletePersonnelHse,
  updatePersonnelHse,
} from "../controllers/personnelHseController.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();
router.use(authenticate);

router.get("/personnels", getAllPersonnelHse);
router.post("/personnels", authenticate, createPersonnelHse);
router.get("/personnels/:id", getPersonnelHseById);
router.patch("/personnels/:id", updatePersonnelHse);
router.delete("/personnels/:id", deletePersonnelHse);

export default router;
