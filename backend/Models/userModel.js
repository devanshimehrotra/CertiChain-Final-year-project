import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    usertype: {
      type: String,
      enum: ["institution", "student", "admin"],
    },

    username: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    password: {
      type: String,
      select: false,
    },

    isAccountVerified: { type: Boolean, default: false },

    verifyOtp: { type: String, default: "" },
    verifyOtpExpireAt: { type: Number, default: 0 },

    resetOtp: { type: String, default: "" },
    resetOtpExpireAt: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  },
);

const userModel = mongoose.models.User || mongoose.model("User", userSchema);

export default userModel;
