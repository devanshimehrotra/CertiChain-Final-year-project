import mongoose from "mongoose";

const institutionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    institutionName: {
      type: String,
      required: true,
      trim: true,
    },

    institutionType: {
      type: String,
      required: true,
    },

    registrationNumber: {
      type: String,
      required: true,
      trim: true,
    },

    contactNumber: {
      type: String,
      required: true,
    },

    country: String,
    state: String,
    city: String,
    address: String,

    adminName: {
      type: String,
      required: true,
    },
    walletAddress: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
    },

    isWalletVerified: {
      type: Boolean,
      default: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    walletLinkNonce: {
      type: String,
      default: null,
    },

    walletLinkNonceExpiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

const Institution =
  mongoose.models.Institution ||
  mongoose.model("Institution", institutionSchema);

export default Institution;
