import express from "express";

import {
  authMiddleware,
  checkUserType,
} from "../Middlewares/authMiddleware.js";

import {
  searchStudents,
  addStudentToInstitution,
  getManagedStudents,
  getStudentProfile,
  updateStudentProfile,
} from "../controllers/studentController.js";

const studentRouter = express.Router();

studentRouter.get(
  "/search-students",
  authMiddleware,
  checkUserType("institution"),
  searchStudents,
);

studentRouter.post(
  "/institution/add-student",
  authMiddleware,
  checkUserType("institution"),
  addStudentToInstitution,
);
studentRouter.get(
  "/institution/managed-students",
  authMiddleware,
  checkUserType("institution"),
  getManagedStudents,
);

studentRouter.get(
  "/profile",
  authMiddleware,
  checkUserType("student"),
  getStudentProfile,
);

studentRouter.put(
  "/update-profile",
  authMiddleware,
  checkUserType("student"),
  updateStudentProfile,
);

export default studentRouter;
