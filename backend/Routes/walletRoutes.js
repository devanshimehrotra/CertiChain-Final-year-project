import { Router } from "express";

import {
  generateWalletLinkMessage,
  verifyAndLinkWallet,
  getWalletStatus,
  getPendingWalletAuthorizations,
  approveInstitutionWallet,
} from "../controllers/walletController.js";
import {
  authMiddleware,
  checkUserType,
} from "../Middlewares/authMiddleware.js";

const walletRouter = Router();

walletRouter.get(
  "/link-message",
  authMiddleware,
  checkUserType("institution"),
  generateWalletLinkMessage,
);

walletRouter.post(
  "/verify-link",
  authMiddleware,
  checkUserType("institution"),
  verifyAndLinkWallet,
);

walletRouter.get(
  "/status",
  authMiddleware,
  checkUserType("institution"),
  getWalletStatus,
);
walletRouter.get(
  "/admin/pending",
  authMiddleware,
  checkUserType("admin"),
  getPendingWalletAuthorizations,
);

walletRouter.post(
  "/admin/approve",
  authMiddleware,
  checkUserType("admin"),
  approveInstitutionWallet,
);

export default walletRouter;
