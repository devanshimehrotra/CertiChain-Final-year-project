import mongoose from "mongoose";
import Student from "../Models/studentModel.js";
import userModel from "../Models/userModel.js";
import Institution from "../Models/institutionModel.js";
import InstitutionStudent from "../Models/institutionStudentModel.js";

export const searchStudents = async (req, res) => {
  try {
    const search = req.query.search?.trim();

    if (!search) {
      return res.status(400).json({
        success: false,
        message: "Please enter a student name, email or contact number.",
      });
    }

    // Escape special regex characters
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const searchRegex = new RegExp(escapedSearch, "i");

    // 1. Search student accounts in User model
    const matchingUsers = await userModel
      .find({
        usertype: "student",
        $or: [{ username: searchRegex }, { email: searchRegex }],
      })
      .select("_id");

    // 2. Search student profiles in Student model
    const matchingStudents = await Student.find({
      $or: [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { contactNumber: searchRegex },
      ],
    }).select("userId");

    // 3. Collect matching User IDs from both models
    const userIds = [
      ...matchingUsers.map((user) => user._id.toString()),
      ...matchingStudents
        .filter((student) => student.userId)
        .map((student) => student.userId.toString()),
    ];

    // Remove duplicate User IDs
    const uniqueUserIds = [...new Set(userIds)];

    // 4. If no matching students found
    if (uniqueUserIds.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No matching students found.",
        total: 0,
        students: [],
      });
    }

    // 5. Fetch matching student profiles
    const students = await Student.find({
      userId: { $in: uniqueUserIds },
    })
      .select(
        "firstName lastName dateOfBirth gender contactNumber alternateEmail country state city address userId",
      )
      .populate({
        path: "userId",
        select: "username email usertype isAccountVerified",
        match: { usertype: "student" },
      })
      .lean();

    // Find the logged-in institution
    const institution = await Institution.findOne({
      userId: req.user._id,
    });

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution not found.",
      });
    }

    // Find students already added by this institution
    const existingRecords = await InstitutionStudent.find({
      institutionId: institution._id,
    }).select("studentId");

    const addedStudentIds = new Set(
      existingRecords.map((record) => record.studentId.toString()),
    );

    // Add isAdded property to every search result
    const studentsWithStatus = students.map((student) => ({
      ...student,
      isAdded: addedStudentIds.has(student._id.toString()),
    }));

    // 6. Remove profiles without a matching student account
    const filteredStudents = students.filter((student) => student.userId);

    return res.status(200).json({
      success: true,
      message: "Students fetched successfully.",
      total: studentsWithStatus.length,
      students: studentsWithStatus,
    });
  } catch (error) {
    console.error("Search students error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to search students.",
      error: error.message,
    });
  }
};
export const addStudentToInstitution = async (req, res) => {
  try {
    const { studentId } = req.body;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: "Student ID is required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    // 1. Find institution belonging to logged-in user
    const institution = await Institution.findOne({
      userId: req.user._id,
    });

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution not found.",
      });
    }

    // 2. Check institution authorization
    if (!institution.isWalletVerified || !institution.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Your institution must be verified by the admin first.",
      });
    }

    // 3. Check whether student exists
    const student = await Student.findById(studentId);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    // 4. Check whether student is already managed
    const existingRecord = await InstitutionStudent.findOne({
      institutionId: institution._id,
      studentId: student._id,
    });

    if (existingRecord) {
      return res.status(409).json({
        success: false,
        message: "This student is already added to your institution.",
      });
    }

    // 5. Create institution-student relationship
    const institutionStudent = await InstitutionStudent.create({
      institutionId: institution._id,
      studentId: student._id,
      addedBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Student added to your institution successfully.",
      data: institutionStudent,
    });
  } catch (error) {
    // Handle duplicate relationship in case of simultaneous requests
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This student is already added to your institution.",
      });
    }

    console.error("Add student to institution error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add student to institution.",
    });
  }
};

export const getManagedStudents = async (req, res) => {
  try {
    // Find logged-in institution
    const institution = await Institution.findOne({
      userId: req.user._id,
    });

    if (!institution) {
      return res.status(404).json({
        success: false,
        message: "Institution not found.",
      });
    }

    // Fetch students managed by this institution
    const managedRecords = await InstitutionStudent.find({
      institutionId: institution._id,
    })
      .populate({
        path: "studentId",
        populate: {
          path: "userId",
          select: "username email isAccountVerified",
        },
      })
      .sort({ createdAt: -1 });

    // Remove records whose student profile no longer exists
    const students = managedRecords
      .filter((record) => record.studentId)
      .map((record) => ({
        ...record.studentId.toObject(),
        addedAt: record.createdAt,
      }));

    return res.status(200).json({
      success: true,
      message: "Managed students fetched successfully.",
      total: students.length,
      students,
    });
  } catch (error) {
    console.error("Get managed students error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch managed students.",
    });
  }
};

// GET STUDENT PROFILE
export const getStudentProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    const student = await Student.findOne({ userId })
      .populate("userId", "username email usertype isAccountVerified")
      .select("-identityNumber -__v");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      student,
    });
  } catch (error) {
    console.error("Get student profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch student profile.",
    });
  }
};

// UPDATE STUDENT PROFILE
export const updateStudentProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    const {
      firstName,
      lastName,
      dateOfBirth,
      gender,
      contactNumber,
      alternateEmail,
      country,
      state,
      city,
      address,
    } = req.body;

    const student = await Student.findOne({ userId });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    // Check whether the state is changing before updating it.
    const stateChanged = state !== undefined && state !== student.state;

    const allowedFields = {
      firstName,
      lastName,
      dateOfBirth,
      gender,
      contactNumber,
      alternateEmail,
      country,
      state,
      city,
      address,
    };

    Object.entries(allowedFields).forEach(([key, value]) => {
      if (value !== undefined) {
        student[key] = value;
      }
    });

    // Reset city if the state changes and no new city is provided.
    if (stateChanged && city === undefined) {
      student.city = "";
    }

    await student.save();

    // Keep User.username synchronized with the student's name.
    await userModel.findByIdAndUpdate(
      userId,
      {
        username: `${student.firstName} ${student.lastName}`.trim(),
      },
      { new: true, runValidators: true },
    );

    const updatedStudent = await Student.findById(student._id)
      .populate("userId", "username email usertype isAccountVerified")
      .select("-identityNumber -__v");

    return res.status(200).json({
      success: true,
      message: "Student profile updated successfully.",
      student: updatedStudent,
    });
  } catch (error) {
    console.error("Update student profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update student profile.",
      error: error.message,
    });
  }
};
