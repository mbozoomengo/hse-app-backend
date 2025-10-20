// routes/distributionRoutes.js
import express from "express";
import {
  getAllDistributions,
  createDistribution,
  getDistributionById,
  deleteDistribution,
  updateDistribution,
} from "../controllers/distributionController.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();

router.get("/distributions", getAllDistributions);
router.post("/distributions", authenticate, createDistribution);
router.get("/distributions/:id", authenticate, getDistributionById);
router.delete("/distributions/:id", deleteDistribution);
router.patch("/distributions/:id", updateDistribution);

export default router;
