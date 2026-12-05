import mongoose from "mongoose";

const institutionStudentSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },

    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// A student can be added only once by the same institution.
institutionStudentSchema.index(
  { institutionId: 1, studentId: 1 },
  { unique: true },
);

const InstitutionStudent =
  mongoose.models.InstitutionStudent ||
  mongoose.model("InstitutionStudent", institutionStudentSchema);

export default InstitutionStudent;
