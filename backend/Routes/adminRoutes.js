import { Router } from "express";

import {
  getAllStudents,
  getAllCertificates,
} from "../controllers/adminController.js";

import {
  authMiddleware,
  checkUserType,
} from "../Middlewares/authMiddleware.js";

import { getAllInstitutions } from "../controllers/adminController.js";

const adminRouter = Router();

adminRouter.get(
  "/students",
  authMiddleware,
  checkUserType("admin"),
  getAllStudents,
);

adminRouter.get(
  "/certificates",
  authMiddleware,
  checkUserType("admin"),
  getAllCertificates,
);

adminRouter.get(
  "/institutions",
  authMiddleware,
  checkUserType("admin"),
  getAllInstitutions,
);

export default adminRouter;
