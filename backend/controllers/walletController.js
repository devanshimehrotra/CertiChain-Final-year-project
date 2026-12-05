import { randomBytes } from "crypto";
import { getAddress, verifyMessage } from "ethers";
import Institution from "../Models/institutionModel.js";
import { isInstitutionAuthorized } from "../blockchain/certificateService.js";
import { provider, certificateContract } from "../blockchain/contract.js";

// Generate a message for MetaMask to sign
export const generateWalletLinkMessage = async (req, res) => {
  try {
    const institution = await Institution.findOne({
      userId: req.user._id,
    });

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution not found",
      });
    }

    if (institution.isWalletVerified) {
      return res.status(400).json({
        success: false,
        message: "Wallet is already verified",
      });
    }

    const nonce = randomBytes(32).toString("hex");

    institution.walletLinkNonce = nonce;
    institution.walletLinkNonceExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await institution.save();

    const message = `CertiChain Wallet Verification

Institution: ${institution._id}

Nonce: ${nonce}

Sign this message to prove ownership of your wallet.
This request does not authorize any blockchain transaction.`;

    return res.status(200).json({
      success: true,
      message: "Wallet verification message generated",
      data: { message },
    });
  } catch (error) {
    console.error("Wallet message error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate wallet verification message",
    });
  }
};

// Verify signature and link wallet
export const verifyAndLinkWallet = async (req, res) => {
  try {
    const { walletAddress, signature } = req.body;

    if (!walletAddress || !signature) {
      return res.status(400).json({
        success: false,
        message: "Wallet address and signature are required",
      });
    }

    let normalizedAddress;

    try {
      normalizedAddress = getAddress(walletAddress);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid wallet address",
      });
    }

    const institution = await Institution.findOne({
      userId: req.user._id,
    });

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution not found",
      });
    }

    if (
      !institution.walletLinkNonce ||
      !institution.walletLinkNonceExpiresAt ||
      institution.walletLinkNonceExpiresAt < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Verification request expired. Please try again.",
      });
    }

    if (
      institution.isWalletVerified &&
      institution.walletAddress?.toLowerCase() !==
        normalizedAddress.toLowerCase()
    ) {
      return res.status(409).json({
        success: false,
        message: "A different wallet is already linked and verified",
      });
    }

    const existingInstitution = await Institution.findOne({
      walletAddress: normalizedAddress.toLowerCase(),
      _id: { $ne: institution._id },
    });

    if (existingInstitution) {
      return res.status(409).json({
        success: false,
        message: "This wallet is already linked to another institution",
      });
    }

    const message = `CertiChain Wallet Verification

Institution: ${institution._id}

Nonce: ${institution.walletLinkNonce}

Sign this message to prove ownership of your wallet.
This request does not authorize any blockchain transaction.`;

    const recoveredAddress = verifyMessage(message, signature);

    if (recoveredAddress.toLowerCase() !== normalizedAddress.toLowerCase()) {
      return res.status(401).json({
        success: false,
        message: "Wallet signature verification failed",
      });
    }

    institution.walletAddress = normalizedAddress.toLowerCase();
    institution.isWalletVerified = true;

    // Nonce can only be used once
    institution.walletLinkNonce = null;
    institution.walletLinkNonceExpiresAt = null;

    await institution.save();

    return res.status(200).json({
      success: true,
      message: "Wallet linked and verified successfully",
      data: {
        walletAddress: institution.walletAddress,
        isWalletVerified: institution.isWalletVerified,
      },
    });
  } catch (error) {
    console.error("Wallet verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify and link wallet",
    });
  }
};

export const getWalletStatus = async (req, res) => {
  try {
    const institution = await Institution.findOne({
      userId: req.user._id,
    });

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        walletAddress: institution.walletAddress,
        isWalletVerified: institution.isWalletVerified,
        isVerified: institution.isVerified,
      },
    });
  } catch (error) {
    console.error("Wallet status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch wallet status",
    });
  }
};

export const getPendingWalletAuthorizations = async (req, res) => {
  try {
    // Find institutions whose wallets are verified
    // but which have not yet received admin approval.
    const institutions = await Institution.find({
      isWalletVerified: true,
      isVerified: { $ne: true },
      walletAddress: { $exists: true, $nin: [null, ""] },
    }).select(
      "institutionName institutionType registrationNumber walletAddress isWalletVerified isVerified createdAt",
    );

    // Check blockchain authorization for each institution
    const pendingInstitutions = await Promise.all(
      institutions.map(async (institution) => {
        const isAuthorized = await isInstitutionAuthorized(
          institution.walletAddress,
        );

        return {
          ...institution.toObject(),
          isAuthorized,
        };
      }),
    );

    return res.status(200).json({
      success: true,
      count: pendingInstitutions.length,
      data: pendingInstitutions,
    });
  } catch (error) {
    console.error("Pending wallet authorization error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch pending wallet authorizations",
    });
  }
};

export const approveInstitutionWallet = async (req, res) => {
  try {
    const { institutionId, transactionHash } = req.body;

    // 1. Validate institution ID
    if (!institutionId) {
      return res.status(400).json({
        success: false,
        message: "Institution ID is required",
      });
    }

    // 2. Find institution
    const institution = await Institution.findById(institutionId);

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution not found",
      });
    }

    // 3. Check wallet verification
    if (!institution.isWalletVerified || !institution.walletAddress) {
      return res.status(403).json({
        success: false,
        message: "Institution wallet is not verified",
      });
    }

    // 4. Check blockchain network
    const network = await provider.getNetwork();
    const expectedChainId = Number(process.env.CHAIN_ID);

    if (!expectedChainId || Number(network.chainId) !== expectedChainId) {
      return res.status(400).json({
        success: false,
        message: "Backend is connected to the wrong blockchain network",
      });
    }

    const contractAddress = await certificateContract.getAddress();

    // 5. Get contract owner
    const owner = await certificateContract.owner();

    // 6. If a transaction hash is supplied, verify the admin transaction
    if (transactionHash) {
      if (!/^0x[a-fA-F0-9]{64}$/.test(transactionHash)) {
        return res.status(400).json({
          success: false,
          message: "Invalid transaction hash",
        });
      }

      const transaction = await provider.getTransaction(transactionHash);
      const receipt = await provider.getTransactionReceipt(transactionHash);

      if (!transaction || !receipt) {
        return res.status(400).json({
          success: false,
          message: "Authorization transaction not found",
        });
      }

      if (receipt.status !== 1) {
        return res.status(400).json({
          success: false,
          message: "Authorization transaction failed",
        });
      }

      // Confirm transaction was sent to our contract
      if (
        !transaction.to ||
        transaction.to.toLowerCase() !== contractAddress.toLowerCase()
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid contract transaction",
        });
      }

      // Confirm transaction was signed by contract owner
      if (transaction.from.toLowerCase() !== owner.toLowerCase()) {
        return res.status(403).json({
          success: false,
          message: "Transaction was not signed by contract owner",
        });
      }

      // Find InstitutionAuthorized event
      const authorizationEvents = [];

      for (const log of receipt.logs) {
        if (log.address.toLowerCase() !== contractAddress.toLowerCase()) {
          continue;
        }

        try {
          const parsedLog = certificateContract.interface.parseLog(log);

          if (parsedLog?.name === "InstitutionAuthorized") {
            authorizationEvents.push(parsedLog);
          }
        } catch {
          // Ignore unrelated events
        }
      }

      // Require exactly one matching authorization event
      const matchingEvents = authorizationEvents.filter((event) => {
        return (
          event.args.institution.toLowerCase() ===
            institution.walletAddress.toLowerCase() &&
          event.args.status === true
        );
      });

      if (matchingEvents.length !== 1) {
        return res.status(400).json({
          success: false,
          message: "Institution authorization event is invalid",
        });
      }
    }

    // 7. Independently verify current blockchain authorization
    const isAuthorized = await isInstitutionAuthorized(
      institution.walletAddress,
    );

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: "Institution wallet is not authorized on blockchain",
      });
    }

    // 8. Update MongoDB only after blockchain verification
    institution.isVerified = true;

    await institution.save();

    return res.status(200).json({
      success: true,
      message: "Institution approved successfully",
      data: {
        institutionId: institution._id,
        institutionName: institution.institutionName,
        walletAddress: institution.walletAddress,
        isWalletVerified: institution.isWalletVerified,
        isVerified: institution.isVerified,
      },
    });
  } catch (error) {
    console.error("Institution approval error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to approve institution",
    });
  }
};
