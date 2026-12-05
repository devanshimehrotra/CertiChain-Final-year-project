import Institution from "../Models/institutionModel.js";

import InstitutionStudent from "../Models/institutionStudentModel.js";
import Certificate from "../Models/certificateModel.js";

export const getInstitutionProfile = async (req, res) => {
  try {
    // Get logged-in user's ID from authentication middleware
    const userId = req.user._id;

    const institution = await Institution.findOne({ userId })
      .populate("userId", "username email usertype")
      .select("-__v");

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Institution profile fetched successfully",
      institution,
    });
  } catch (error) {
    console.error("Get institution profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch institution profile",
      error: error.message,
    });
  }
};

export const updateInstitutionProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    const {
      institutionName,
      institutionType,
      adminName,
      contactNumber,
      country,
      state,
      city,
      address,
    } = req.body;

    // Find institution belonging to logged-in user
    const institution = await Institution.findOne({ userId });

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution profile not found",
      });
    }

    // Update only allowed fields
    const allowedFields = {
      institutionName,
      institutionType,
      adminName,
      contactNumber,
      country,
      state,
      city,
      address,
    };

    Object.entries(allowedFields).forEach(([key, value]) => {
      if (value !== undefined) {
        institution[key] = value;
      }
    });

    // Reset city if state changes and city is not provided
    if (
      state !== undefined &&
      state !== institution.state &&
      city === undefined
    ) {
      institution.city = "";
    }

    await institution.save();

    // Fetch updated institution with user details
    const updatedInstitution = await Institution.findOne({ userId })
      .populate("userId", "username email usertype")
      .select("-__v");

    return res.status(200).json({
      success: true,
      message: "Institution profile updated successfully",
      institution: updatedInstitution,
    });
  } catch (error) {
    console.error("Update institution profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update institution profile",
      error: error.message,
    });
  }
};
export const getInstitutionDashboardStats = async (req, res) => {
  try {
    const institution = await Institution.findOne({
      userId: req.user._id,
    });

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution not found.",
      });
    }

    const [
      totalStudents,
      totalCertificates,
      activeCertificates,
      revokedCertificates,
    ] = await Promise.all([
      InstitutionStudent.countDocuments({
        institutionId: institution._id,
      }),

      Certificate.countDocuments({
        institutionId: institution._id,
      }),

      Certificate.countDocuments({
        institutionId: institution._id,
        status: "Issued",
      }),

      Certificate.countDocuments({
        institutionId: institution._id,
        status: "Revoked",
      }),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalCertificates,
        activeCertificates,
        revokedCertificates,
        isWalletVerified: institution.isWalletVerified,
        isVerified: institution.isVerified,
      },
    });
  } catch (error) {
    console.error("Institution dashboard stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics.",
    });
  }
};
