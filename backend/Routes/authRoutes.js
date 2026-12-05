import { Router } from "express";

// Controller
import * as authController from "../controllers/authController.js";

// Middleware
import { verifyToken } from "../Middlewares/authMiddleware.js";

const authRouter = Router();

// Routes
authRouter.post("/register-institution", authController.registerInstitution);
authRouter.post("/register-student", authController.registerStudent);

authRouter.post("/verify-account", authController.VerifyEmail);

authRouter.post("/login", authController.Login);

authRouter.get("/refresh-token", authController.RefreshToken);

authRouter.post(
  "/send-reset-password-otp",
  authController.sendResetPasswordOtp,
);
authRouter.post("/reset-password", authController.resetPassword);

authRouter.post("/send-resend-otp", authController.ResendOtp);

authRouter.get("/get-me", authController.GetMe);

authRouter.get("/logout", authController.Logout);
authRouter.get("/logout-all", authController.LogoutAll);

export default authRouter;
