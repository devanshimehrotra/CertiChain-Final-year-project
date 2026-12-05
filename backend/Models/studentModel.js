import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    // Link to common User account
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Personal Information
    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
    },

    dateOfBirth: {
      type: Date,
      required: true,
    },

    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer_not_to_say"],
    },

    // Contact Information
    contactNumber: {
      type: String,
      required: true,
      trim: true,
    },

    alternateEmail: {
      type: String,
      lowercase: true,
      trim: true,
    },

    // Address Information
    country: {
      type: String,
      trim: true,
    },

    state: {
      type: String,
      trim: true,
    },

    city: {
      type: String,
      trim: true,
    },

    address: {
      type: String,
      trim: true,
    },

    // Identity Information
    identityType: {
      type: String,
      enum: [
        "Aadhaar Card",
        "Passport",
        "Driving License",
        "Voter ID",
        "PAN Card",
        "Other",
      ],
      default: null,
    },

    identityNumber: {
      type: String,
      trim: true,
      select: false,
    },

    // Verification
    isIdentityVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

const Student =
  mongoose.models.Student || mongoose.model("Student", studentSchema);

export default Student;
