import mongoose from "mongoose";

const certificateSchema = new mongoose.Schema(
  {
    // Relationships - Immutable
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      immutable: true,
    },

    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
      immutable: true,
    },

    // Certificate Details - Immutable
    certificateName: {
      type: String,
      required: true,
      trim: true,
      immutable: true,
    },

    certificateNumber: {
      type: String,
      trim: true,
      immutable: true,
    },

    // PDF Details - Immutable
    fileName: {
      type: String,
      required: true,
      immutable: true,
    },

    fileUrl: {
      type: String,
      required: true,
      immutable: true,
    },

    // Blockchain Details - Immutable
    certificateHash: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      match: /^0x[a-f0-9]{64}$/,
      immutable: true,
    },

    transactionHash: {
      type: String,
      unique: true,
      sparse: true,
      immutable: true,
    },

    issuerWallet: {
      type: String,
      required: true,
      lowercase: true,
      immutable: true,
    },

    contractAddress: {
      type: String,
      required: true,
      lowercase: true,
      immutable: true,
    },

    chainId: {
      type: Number,
      default: 11155111,
      immutable: true,
    },

    issuedAt: {
      type: Date,
      required: true,
      immutable: true,
    },

    // Status - Controlled through revocation workflow
    status: {
      type: String,
      enum: ["Issued", "Revoked"],
      default: "Issued",
    },

    revocationTransactionHash: {
      type: String,
    },

    revokedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

const Certificate =
  mongoose.models.Certificate ||
  mongoose.model("Certificate", certificateSchema);

export default Certificate;
