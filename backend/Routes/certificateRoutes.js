import { Router } from "express";
import upload from "../Middlewares/uploadMiddleware.js";
import { generateCertificateHash } from "../utils/certificateHash.js";
import { saveCertificateFile } from "../utils/saveCertificateFile.js";
import {
  verifyCertificate,
  saveIssuedCertificate,
} from "../controllers/certificateController.js";
import { getStudentCertificates } from "../controllers/certificateController.js";
import {
  authMiddleware,
  checkUserType,
} from "../Middlewares/authMiddleware.js";

import {
  getMyCertificates,
  viewCertificatePdf,
  revokeCertificate,
} from "../controllers/certificateController.js";

const certificateRouter = Router();

certificateRouter.post(
  "/verify",
  upload.single("certificate"),
  verifyCertificate,
);

certificateRouter.post(
  "/generate-hash",
  upload.single("certificate"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Certificate PDF is required",
        });
      }

      // Generate SHA-256 hash
      const certificateHash = generateCertificateHash(req.file.buffer);

      // Save PDF permanently
      const savedFile = await saveCertificateFile(req.file.buffer);

      return res.status(200).json({
        success: true,
        message: "Certificate uploaded and hash generated successfully",
        data: {
          fileName: savedFile.fileName,
          fileUrl: savedFile.fileUrl,
          certificateHash,
        },
      });
    } catch (error) {
      console.error("Certificate upload error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to process certificate PDF",
      });
    }
  },
);

certificateRouter.post(
  "/save-issued",
  authMiddleware,
  checkUserType("institution"),
  saveIssuedCertificate,
);
certificateRouter.get(
  "/institution/student/:studentId",
  authMiddleware,
  checkUserType("institution"),
  getStudentCertificates,
);
certificateRouter.get(
  "/student/my-certificates",
  authMiddleware,
  checkUserType("student"),
  getMyCertificates,
);
certificateRouter.post(
  "/institution/revoke/:certificateId",
  authMiddleware,
  checkUserType("institution"),
  revokeCertificate,
);
certificateRouter.get("/:certificateId/pdf", viewCertificatePdf);
export default certificateRouter;
