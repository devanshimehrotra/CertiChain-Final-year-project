import express from "express";
import { authMiddleware } from "../Middlewares/authMiddleware.js";
import { checkUserType } from "../Middlewares/authMiddleware.js";
import {
  getInstitutionProfile,
  updateInstitutionProfile,
} from "../controllers/institutionController.js";
import { getInstitutionDashboardStats } from "../controllers/institutionController.js";

const institutionRouter = express.Router();

institutionRouter.get(
  "/profile",
  authMiddleware,
  checkUserType("institution"),
  getInstitutionProfile,
);
institutionRouter.put(
  "/update-profile",
  authMiddleware,
  checkUserType("institution"),
  updateInstitutionProfile,
);

institutionRouter.get(
  "/dashboard-stats",
  authMiddleware,
  checkUserType("institution"),
  getInstitutionDashboardStats,
);

export default institutionRouter;
