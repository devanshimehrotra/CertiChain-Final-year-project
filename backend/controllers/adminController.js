import Student from "../Models/studentModel.js";
import Certificate from "../Models/certificateModel.js";
import Institution from "../Models/institutionModel.js";

// GET ALL STUDENTS
export const getAllStudents = async (req, res) => {
  try {
    const students = await Student.find()
      .populate("userId", "username email usertype isAccountVerified")
      .select("-identityNumber -__v")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: students.length,
      students,
    });
  } catch (error) {
    console.error("Get all students error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch students.",
    });
  }
};

// GET ALL CERTIFICATES
export const getAllCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find()
      .populate({
        path: "studentId",
        select: "firstName lastName userId",
        populate: {
          path: "userId",
          select: "username email",
        },
      })
      .populate("institutionId", "institutionName institutionType")
      .sort({ issuedAt: -1 });

    return res.status(200).json({
      success: true,
      total: certificates.length,
      certificates,
    });
  } catch (error) {
    console.error("Get all certificates error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch certificates.",
    });
  }
};

export const getAllInstitutions = async (req, res) => {
  try {
    const institutions = await Institution.find()
      .populate("userId", "username email usertype isAccountVerified")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: institutions.length,
      institutions,
    });
  } catch (error) {
    console.error("Get all institutions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch institutions.",
    });
  }
};
