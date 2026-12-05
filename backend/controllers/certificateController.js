import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";
import { verifyCertificateOnBlockchain } from "../blockchain/certificateService.js";
import { saveCertificateFile } from "../utils/saveCertificateFile.js";

import Certificate from "../Models/certificateModel.js";
import Institution from "../Models/institutionModel.js";
import Student from "../Models/studentModel.js";

import { generateCertificateHash } from "../utils/certificateHash.js";

import { provider, certificateContract } from "../blockchain/contract.js";

import { verifyIssuanceTransaction } from "../blockchain/issuanceService.js";

import { isInstitutionAuthorized } from "../blockchain/certificateService.js";
import InstitutionStudent from "../Models/institutionStudentModel.js";

const verifyStoredIssuance = async (certificate) => {
  try {
    const [network, contractAddress, receipt, transaction] = await Promise.all([
      provider.getNetwork(),
      certificateContract.getAddress(),
      provider.getTransactionReceipt(certificate.transactionHash),
      provider.getTransaction(certificate.transactionHash),
    ]);

    if (!receipt || !transaction || receipt.status !== 1) {
      return false;
    }

    // Confirm the transaction was sent to this contract.
    if (
      !transaction.to ||
      transaction.to.toLowerCase() !== contractAddress.toLowerCase()
    ) {
      return false;
    }

    // Confirm the transaction sender matches the recorded issuer.
    if (
      transaction.from.toLowerCase() !== certificate.issuerWallet.toLowerCase()
    ) {
      return false;
    }

    // Confirm the database records the correct contract and network.
    if (
      certificate.contractAddress.toLowerCase() !==
        contractAddress.toLowerCase() ||
      Number(certificate.chainId) !== Number(network.chainId)
    ) {
      return false;
    }

    // Find the CertificateIssued event in this transaction.
    const issuedEvent = receipt.logs
      .map((log) => {
        try {
          return certificateContract.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find(
        (event) =>
          event &&
          event.name === "CertificateIssued" &&
          event.args.certificateHash.toLowerCase() ===
            certificate.certificateHash.toLowerCase() &&
          event.args.issuer.toLowerCase() ===
            certificate.issuerWallet.toLowerCase(),
      );

    return Boolean(issuedEvent);
  } catch (error) {
    console.error("Stored issuance verification error:", error);
    return false;
  }
};

export const verifyCertificate = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a certificate PDF",
      });
    }

    // 1. Hash the uploaded PDF.
    const certificateHash = generateCertificateHash(req.file.buffer);

    // 2. Verify the hash against the blockchain.
    const blockchainResult =
      await verifyCertificateOnBlockchain(certificateHash);

    // 3. Find the exact certificate record in MongoDB.
    const certificate = await Certificate.findOne({
      certificateHash: certificateHash.toLowerCase(),
    })
      .populate({
        path: "studentId",
        select: "firstName lastName userId",
        populate: {
          path: "userId",
          select: "username",
        },
      })
      .populate(
        "institutionId",
        "institutionName institutionType registrationNumber city state country",
      );

    // 4. A revoked status is authoritative only when confirmed on-chain.
    const isRevoked =
      blockchainResult.exists === true && blockchainResult.isRevoked === true;

    // 5. A hash must exist both on-chain and in MongoDB.
    if (!blockchainResult.exists || !certificate) {
      return res.status(200).json({
        success: true,
        message: !blockchainResult.exists
          ? "Certificate hash not found on blockchain"
          : "Certificate record not found in CertiChain",
        data: {
          isValid: false,
          isRevoked: false,
          certificateHash,
          certificateId: certificate?._id || null,
        },
      });
    }

    // 6. If blockchain confirms revocation, report revoked.
    if (isRevoked) {
      return res.status(200).json({
        success: true,
        message: "Certificate has been revoked",
        data: {
          isValid: false,
          isRevoked: true,
          certificateHash,
          certificateId: certificate._id,
          certificateName: certificate.certificateName,
          certificateNumber: certificate.certificateNumber,
          revokedAt: certificate.revokedAt || null,
        },
      });
    }

    // 7. Compare MongoDB issuer with blockchain issuer.
    const issuerMatches =
      certificate.issuerWallet?.toLowerCase() ===
      blockchainResult.issuer?.toLowerCase();

    // 8. Verify issuance transaction and stored metadata.
    const issuanceMatches = await verifyStoredIssuance(certificate);

    // 9. Check MongoDB status consistency.
    const statusMatches = certificate.status === "Issued";

    const isValid =
      blockchainResult.isValid === true &&
      issuerMatches &&
      issuanceMatches &&
      statusMatches;

    if (!isValid) {
      return res.status(200).json({
        success: true,
        message:
          "Certificate verification failed. Record integrity mismatch detected.",
        data: {
          isValid: false,
          isRevoked: false,
          certificateHash,
          certificateId: certificate._id,
        },
      });
    }

    // 10. Return public certificate details.
    return res.status(200).json({
      success: true,
      message: "Certificate is authentic",
      data: {
        isValid: true,
        isRevoked: false,
        certificateHash,
        certificateId: certificate._id,
        certificateName: certificate.certificateName,
        certificateNumber: certificate.certificateNumber,
        studentId: certificate.studentId || null,
        institutionId: certificate.institutionId || null,
        issuer: blockchainResult.issuer,
        issuerWallet: certificate.issuerWallet,
        transactionHash: certificate.transactionHash,
        contractAddress: certificate.contractAddress,
        chainId: certificate.chainId,
        issuedAt: certificate.issuedAt,
        revokedAt: null,
        fileUrl: certificate.fileUrl,
      },
    });
  } catch (error) {
    console.error("Verify certificate error:", error);

    return res.status(500).json({
      success: false,
      message: "Certificate verification failed",
    });
  }
};

export const saveIssuedCertificate = async (req, res) => {
  try {
    const {
      studentId,
      certificateName,
      certificateNumber,
      fileName,
      certificateHash,
      transactionHash,
    } = req.body;

    // 1. Validate required fields
    if (
      !studentId ||
      !certificateName ||
      !fileName ||
      !certificateHash ||
      !transactionHash
    ) {
      return res.status(400).json({
        success: false,
        message: "Required certificate details are missing",
      });
    }

    // 2. Find logged-in institution
    const institution = await Institution.findOne({
      userId: req.user._id,
    });

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution not found",
      });
    }

    // 3. Check admin approval
    if (!institution.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Your institution has not been approved by admin",
      });
    }

    // 4. Check wallet verification
    if (!institution.isWalletVerified || !institution.walletAddress) {
      return res.status(403).json({
        success: false,
        message: "Your institution wallet is not verified",
      });
    }

    // 5. Find student
    const student = await Student.findById(studentId);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // 6. Validate certificate hash
    if (!/^0x[a-fA-F0-9]{64}$/.test(certificateHash)) {
      return res.status(400).json({
        success: false,
        message: "Invalid certificate hash",
      });
    }

    // 7. Check blockchain wallet authorization
    const isAuthorized = await isInstitutionAuthorized(
      institution.walletAddress,
    );

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: "Your institution wallet is not authorized by admin",
      });
    }

    // 8. Check duplicate certificate
    const existingCertificate = await Certificate.findOne({
      certificateHash: certificateHash.toLowerCase(),
    });

    if (existingCertificate) {
      return res.status(409).json({
        success: false,
        message: "Certificate already exists",
      });
    }

    // 9. Verify blockchain transaction
    const issuance = await verifyIssuanceTransaction(
      transactionHash,
      certificateHash,
      institution.walletAddress,
    );

    // 10. Get blockchain details
    const network = await provider.getNetwork();
    const contractAddress = await certificateContract.getAddress();

    const filePath = path.resolve("uploads", "certificates", fileName);

    await fs.access(filePath);

    // 11. Save certificate in MongoDB
    const certificate = await Certificate.create({
      studentId,
      institutionId: institution._id,
      certificateName,
      certificateNumber,
      fileName,
      fileUrl: `/uploads/certificates/${fileName}`,
      certificateHash: issuance.certificateHash.toLowerCase(),
      transactionHash: issuance.transactionHash,
      issuerWallet: issuance.issuer.toLowerCase(),
      contractAddress: contractAddress.toLowerCase(),
      chainId: Number(network.chainId),
      issuedAt: issuance.issuedAt,
      status: "Issued",
    });

    return res.status(201).json({
      success: true,
      message: "Certificate saved successfully",
      data: certificate,
    });
  } catch (error) {
    console.error("Save certificate error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save certificate",
    });
  }
};
export const getStudentCertificates = async (req, res) => {
  try {
    const { studentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    const institution = await Institution.findOne({
      userId: req.user._id,
    });

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution not found.",
      });
    }

    // Confirm that this student is managed by this institution.
    const isManaged = await InstitutionStudent.findOne({
      institutionId: institution._id,
      studentId,
    });

    if (!isManaged) {
      return res.status(403).json({
        success: false,
        message: "This student is not managed by your institution.",
      });
    }

    // Fetch only certificates issued by this institution to this student.
    const certificates = await Certificate.find({
      institutionId: institution._id,
      studentId,
    }).sort({ issuedAt: -1 });

    return res.status(200).json({
      success: true,
      total: certificates.length,
      certificates,
    });
  } catch (error) {
    console.error("Get student certificates error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch student certificates.",
    });
  }
};

// GET ALL CERTIFICATES FOR LOGGED-IN STUDENT
export const getMyCertificates = async (req, res) => {
  try {
    const student = await Student.findOne({
      userId: req.user._id,
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    const certificates = await Certificate.find({
      studentId: student._id,
    })
      .populate("institutionId", "institutionName institutionType")
      .sort({ issuedAt: -1 });

    return res.status(200).json({
      success: true,
      total: certificates.length,
      certificates,
    });
  } catch (error) {
    console.error("Get student certificates error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch certificates.",
    });
  }
};

export const viewCertificatePdf = async (req, res) => {
  try {
    const { certificateId } = req.params;

    // 1. Validate MongoDB certificate ID
    if (!mongoose.Types.ObjectId.isValid(certificateId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid certificate ID",
      });
    }

    // 2. Find certificate in MongoDB
    const certificate = await Certificate.findById(certificateId);

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found",
      });
    }

    // 3. Safely resolve the stored PDF path
    const safeFileName = path.basename(certificate.fileName);

    const uploadDirectory = path.resolve("uploads", "certificates");
    const filePath = path.resolve(uploadDirectory, safeFileName);

    if (
      !certificate.fileName ||
      safeFileName !== certificate.fileName ||
      !filePath.startsWith(uploadDirectory + path.sep)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid certificate file path",
      });
    }

    // 4. Read the actual PDF from backend storage
    let fileBuffer;

    try {
      fileBuffer = await fs.readFile(filePath);
    } catch (error) {
      if (error.code === "ENOENT") {
        return res.status(404).json({
          success: false,
          message: "Certificate PDF file not found",
        });
      }

      throw error;
    }

    // 5. Verify stored PDF integrity
    const currentHash = generateCertificateHash(fileBuffer);

    if (
      currentHash.toLowerCase() !== certificate.certificateHash.toLowerCase()
    ) {
      console.error(`PDF tampering detected for certificate: ${certificateId}`);

      return res.status(409).json({
        success: false,
        message:
          "Certificate file integrity check failed. The PDF may have been modified.",
        isTampered: true,
      });
    }

    // 6. Verify certificate hash against blockchain
    const blockchainResult = await verifyCertificateOnBlockchain(
      certificate.certificateHash,
    );

    if (!blockchainResult.exists) {
      return res.status(409).json({
        success: false,
        message: "Certificate does not exist on the blockchain",
      });
    }

    // 7. Blockchain is authoritative for revocation
    if (blockchainResult.isRevoked) {
      return res.status(410).json({
        success: false,
        message: "This certificate has been revoked",
        isRevoked: true,
      });
    }

    // 8. Verify issuer consistency
    const issuerMatches =
      certificate.issuerWallet?.toLowerCase() ===
      blockchainResult.issuer?.toLowerCase();

    if (!issuerMatches) {
      return res.status(409).json({
        success: false,
        message: "Certificate issuer verification failed",
      });
    }

    // 9. Verify original issuance transaction and metadata
    const issuanceMatches = await verifyStoredIssuance(certificate);

    if (!issuanceMatches) {
      return res.status(409).json({
        success: false,
        message: "Certificate issuance verification failed",
      });
    }

    // 10. Check MongoDB status consistency
    if (certificate.status !== "Issued") {
      return res.status(409).json({
        success: false,
        message: "Certificate status is inconsistent with blockchain",
      });
    }

    // 11. Ensure blockchain confirms the certificate is valid
    if (!blockchainResult.isValid) {
      return res.status(409).json({
        success: false,
        message: "Certificate blockchain verification failed",
      });
    }

    // 12. Return verified PDF
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${safeFileName}"`);
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("X-Content-Type-Options", "nosniff");

    return res.status(200).send(fileBuffer);
  } catch (error) {
    console.error("View certificate PDF error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve certificate PDF",
    });
  }
};

export const revokeCertificate = async (req, res) => {
  try {
    const { certificateId } = req.params;
    const { transactionHash } = req.body;

    if (!mongoose.Types.ObjectId.isValid(certificateId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid certificate ID",
      });
    }

    if (!transactionHash || !/^0x[a-fA-F0-9]{64}$/.test(transactionHash)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction hash",
      });
    }

    // 1. Find logged-in institution
    const institution = await Institution.findOne({
      userId: req.user._id,
    });

    if (
      !institution ||
      !institution.isVerified ||
      !institution.isWalletVerified
    ) {
      return res.status(403).json({
        success: false,
        message: "Institution is not verified",
      });
    }

    // 2. Find certificate
    const certificate = await Certificate.findById(certificateId);

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found",
      });
    }

    // 3. Ensure this institution owns the certificate
    if (certificate.institutionId.toString() !== institution._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to revoke this certificate",
      });
    }

    if (certificate.status === "Revoked") {
      return res.status(409).json({
        success: false,
        message: "Certificate is already revoked",
      });
    }

    // 4. Verify the connected institution wallet is the original issuer
    if (
      !certificate.issuerWallet ||
      certificate.issuerWallet.toLowerCase() !==
        institution.walletAddress?.toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message:
          "Only the original issuing institution can revoke this certificate",
      });
    }

    // 5. Retrieve transaction and receipt
    const [network, contractAddress, transaction, receipt] = await Promise.all([
      provider.getNetwork(),
      certificateContract.getAddress(),
      provider.getTransaction(transactionHash),
      provider.getTransactionReceipt(transactionHash),
    ]);

    if (!transaction || !receipt || receipt.status !== 1) {
      return res.status(400).json({
        success: false,
        message: "Revocation transaction is not confirmed successfully",
      });
    }

    // 6. Check transaction destination and sender
    if (
      !transaction.to ||
      transaction.to.toLowerCase() !== contractAddress.toLowerCase() ||
      transaction.from.toLowerCase() !== certificate.issuerWallet.toLowerCase()
    ) {
      return res.status(400).json({
        success: false,
        message: "Revocation transaction details do not match",
      });
    }

    // 7. Check stored contract and network
    if (
      certificate.contractAddress?.toLowerCase() !==
        contractAddress.toLowerCase() ||
      Number(certificate.chainId) !== Number(network.chainId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Certificate contract or network mismatch",
      });
    }

    // 8. Verify the CertificateRevoked event
    const revokedEvent = receipt.logs
      .filter(
        (log) => log.address.toLowerCase() === contractAddress.toLowerCase(),
      )
      .map((log) => {
        try {
          return certificateContract.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find(
        (event) =>
          event &&
          event.name === "CertificateRevoked" &&
          event.args[0].toLowerCase() ===
            certificate.certificateHash.toLowerCase(),
      );

    if (!revokedEvent) {
      return res.status(400).json({
        success: false,
        message: "Valid certificate revocation event not found",
      });
    }

    // 9. Confirm revocation using blockchain state
    const blockchainResult = await verifyCertificateOnBlockchain(
      certificate.certificateHash,
    );

    if (
      blockchainResult.exists !== true ||
      blockchainResult.isRevoked !== true
    ) {
      return res.status(400).json({
        success: false,
        message: "Blockchain has not confirmed certificate revocation",
      });
    }

    // 10. Get actual blockchain block timestamp
    const block = await provider.getBlock(receipt.blockNumber);

    if (!block) {
      return res.status(400).json({
        success: false,
        message: "Unable to retrieve revocation block",
      });
    }

    // 11. Update MongoDB only after all blockchain checks pass
    certificate.status = "Revoked";
    certificate.revocationTransactionHash = transactionHash;
    certificate.revokedAt = new Date(Number(block.timestamp) * 1000);

    await certificate.save();

    return res.status(200).json({
      success: true,
      message: "Certificate successfully revoked",
      certificate: {
        _id: certificate._id,
        status: certificate.status,
        revocationTransactionHash: certificate.revocationTransactionHash,
        revokedAt: certificate.revokedAt,
      },
    });
  } catch (error) {
    console.error("Revoke certificate error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to revoke certificate",
    });
  }
};
