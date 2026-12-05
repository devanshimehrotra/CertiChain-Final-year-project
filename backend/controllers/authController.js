import crypto from "crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Files
import config from "../config/config.js";
import sendEmail from "../config/nodemailer.js";

// HTTP Templates For mail
import verificationEmail from "../MailTemplates/verificationTemplate.js";
import sendotpEmail from "../MailTemplates/sendotpEmail.js";

// Models
import userModel from "../Models/userModel.js";
import sessionModel from "../Models/sessionModel.js";
import Institution from "../Models/institutionModel.js";
import Student from "../Models/studentModel.js";

import { ref } from "process";

// institution register

export const registerInstitution = async (req, res) => {
  let createdUser = null;

  try {
    const {
      institutionName,
      institutionType,
      registrationNumber,
      officialEmail,
      contactNumber,
      country,
      state,
      city,
      address,
      adminName,
      password,
    } = req.body;

    // 1. Validate required fields
    if (
      !institutionName ||
      !institutionType ||
      !registrationNumber ||
      !officialEmail ||
      !contactNumber ||
      !adminName ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields.",
      });
    }

    // 2. Normalize input
    const email = officialEmail.trim().toLowerCase();

    // 3. Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    // 4. Validate password
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    // 5. Normalize registration number
    const normalizedRegistrationNumber = registrationNumber.trim();

    // 6. Check existing user
    const existingUser = await userModel.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // 7. Check existing institution
    const existingInstitution = await Institution.findOne({
      registrationNumber: normalizedRegistrationNumber,
    });

    if (existingInstitution) {
      return res.status(409).json({
        success: false,
        message: "This institution is already registered.",
      });
    }

    // 8. Hash password using SHA-256
    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

    // 9. Generate OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    const otpExpireAt = Date.now() + 10 * 60 * 1000;

    // 10. Create User account
    createdUser = await userModel.create({
      username: adminName.trim(),
      email,
      password: hashedPassword,
      usertype: "institution",
      isAccountVerified: false,
      verifyOtp: otp,
      verifyOtpExpireAt: otpExpireAt,
    });

    // 11. Create Institution profile
    try {
      await Institution.create({
        userId: createdUser._id,
        institutionName: institutionName.trim(),
        institutionType,
        registrationNumber: normalizedRegistrationNumber,
        contactNumber: contactNumber.trim(),
        country: country?.trim(),
        state: state?.trim(),
        city: city?.trim(),
        address: address?.trim(),
        adminName: adminName.trim(),
      });
    } catch (institutionError) {
      // Rollback User if Institution creation fails
      await userModel.findByIdAndDelete(createdUser._id);
      createdUser = null;

      throw institutionError;
    }

    // 12. Send verification email
    let emailSent = true;

    try {
      await sendEmail(
        email,
        "Verify Your CertiChain Account",
        verificationEmail(otp, adminName.trim()),
      );
    } catch (emailError) {
      console.error("Institution OTP email error:", emailError);
      emailSent = false;
    }

    // 13. Success response
    return res.status(201).json({
      success: true,
      message: emailSent
        ? "Institution registered successfully. OTP sent to your email."
        : "Institution registered, but verification email could not be sent. Please request a new OTP.",
      email,
      emailSent,
    });
  } catch (error) {
    console.error("Institution registration error:", error);

    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "This email or institution registration number already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Something went wrong during institution registration.",
    });
  }
};

// student register
export const registerStudent = async (req, res) => {
  let createdUser = null;

  try {
    const {
      firstName,
      lastName,
      email,
      password,

      dateOfBirth,
      gender,
      contactNumber,
      alternateEmail,
      country,
      state,
      city,
      address,
      identityType,
      identityNumber,
    } = req.body;

    // 1. Validate required fields
    if (
      !firstName ||
      !lastName ||
      !email ||
      !password ||
      !dateOfBirth ||
      !contactNumber ||
      !gender
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    // 2. Normalize input
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedFirstName = firstName.trim();
    const normalizedLastName = lastName.trim();

    // 3. Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    // 4. Validate password
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    // 5. Validate date of birth
    const dob = new Date(dateOfBirth);

    if (Number.isNaN(dob.getTime()) || dob >= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date of birth.",
      });
    }

    // 6. Validate gender
    const allowedGenders = ["male", "female", "other", "prefer_not_to_say"];

    if (gender && !allowedGenders.includes(gender)) {
      return res.status(400).json({
        success: false,
        message: "Invalid gender selection.",
      });
    }

    // 7. Check existing account
    const existingUser = await userModel.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // 8. Generate OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    const otpExpireAt = Date.now() + 10 * 60 * 1000;

    // 9. Hash password
    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

    // 10. Create User account
    createdUser = await userModel.create({
      username: `${normalizedFirstName} ${normalizedLastName}`,
      email: normalizedEmail,
      password: hashedPassword,
      usertype: "student",
      isAccountVerified: false,
      verifyOtp: otp,
      verifyOtpExpireAt: otpExpireAt,
    });

    // 11. Create Student profile
    try {
      await Student.create({
        userId: createdUser._id,

        // Personal Information
        firstName: normalizedFirstName,
        lastName: normalizedLastName,
        dateOfBirth: dob,
        gender,

        // Contact Information
        contactNumber: contactNumber.trim(),
        alternateEmail: alternateEmail?.trim().toLowerCase(),

        // Address Information
        country: country?.trim(),
        state: state?.trim(),
        city: city?.trim(),
        address: address?.trim(),

        // Identity Information
        identityType,
        identityNumber: identityNumber?.trim(),
      });
    } catch (studentError) {
      // Rollback User if Student creation fails
      await userModel.findByIdAndDelete(createdUser._id);
      createdUser = null;

      throw studentError;
    }

    // 12. Send verification email
    let emailSent = true;

    try {
      await sendEmail(
        normalizedEmail,
        "Verify Your CertiChain Account",
        verificationEmail(otp, normalizedFirstName),
      );
    } catch (emailError) {
      console.error("Student verification email error:", emailError);
      emailSent = false;
    }

    // 13. Success response
    return res.status(201).json({
      success: true,
      message: emailSent
        ? "Student account created successfully. Please verify your email."
        : "Student account created, but verification email could not be sent. Please request a new OTP.",
      email: normalizedEmail,
      emailSent,
    });
  } catch (error) {
    console.error("Student Registration Error:", error);

    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "An account or student record with these details already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error during student registration.",
    });
  }
};

// export async function Register(req, res) {
//   const { usertype, username, email, password } = req.body;

//   if (!username || !email || !password) {
//     return res
//       .status(400)
//       .json({ success: false, message: "Missing Details " });
//   }

//   // Check minimum password length
//   if (password.length < 8) {
//     return res.status(400).json({
//       success: false,
//       message: "Password must be at least 8 characters long",
//     });
//   }

//   try {
//     const isAlreadyRegistered = await userModel.findOne({ email });

//     // Check if user Already Registered
//     if (isAlreadyRegistered) {
//       return res
//         .status(409)
//         .json({ success: false, message: "Username or Email Already exists" });
//     }

//     // Hash Password
//     const hashedPassword = crypto
//       .createHash("sha256")
//       .update(password)
//       .digest("hex");

//     // Create New User
//     const user = await userModel.create({
//       usertype,
//       username,
//       email,
//       password: hashedPassword,
//     });

//     // Generate OTP
//     const otp = String(Math.floor(100000 + Math.random() * 900000));

//     // Save OTP and expiry
//     user.verifyOtp = otp;
//     user.verifyOtpExpireAt = Date.now() + 10 * 60 * 1000;
//     // Valid for 10 minutes

//     await user.save();

//     // Send verification email
//     const mailOptions = {
//       to: email,
//       subject: "Verify Your CertiChain Account",
//       html: verificationEmail(otp, username),
//     };

//     await sendEmail(mailOptions.to, mailOptions.subject, mailOptions.html);

//     return res.status(201).json({
//       success: true,
//       message:
//         "User registered Successfully. A OTP has been sent to your Email. Please Verify your Email ",
//     });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// }

export const VerifyEmail = async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ success: false, message: "Missing Details" });
  }
  try {
    const user = await userModel.findOne({ email: email });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User Not Found" });
    }

    if (user.isAccountVerified) {
      return res.status(409).json({
        success: false,
        message: "Account Already Verified",
      });
    }

    if (user.verifyOtp === "" || user.verifyOtp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    if (user.verifyOtpExpireAt < Date.now()) {
      return res.status(401).json({ success: false, message: "OTP Expired" });
    }

    user.isAccountVerified = true;
    user.verifyOtp = "";
    user.verifyOtpExpireAt = 0;

    await user.save();
    return res
      .status(200)
      .json({ success: true, message: "Email Verified Succesfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export async function Login(req, res) {
  const { email, password } = req.body;

  console.log("email" + email);
  console.log("password" + password);

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password Required",
    });
  }

  try {
    const user = await userModel.findOne({ email }).select("+password");

    if (!user) {
      return res.status(404).json({ success: false, message: "No user Found" });
    }

    //  Hash the password entered during login
    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

    console.log(hashedPassword);
    console.log(user.password);

    // Compare with password stored in DB
    if (hashedPassword !== user.password) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }

    // Check email verification
    if (!user.isAccountVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email first",
      });
    }

    //  Create refresh token
    const refreshToken = jwt.sign({ id: user._id }, config.JWT_SECRET, {
      expiresIn: "1d",
    });

    //  Hash refresh token
    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    // 6. Create session
    const session = await sessionModel.create({
      user: user._id,
      refreshTokenHash,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    // 7. Create access token
    const accessToken = jwt.sign({ id: user._id }, config.JWT_SECRET, {
      expiresIn: "15min",
    });

    // 8. Store refresh token in cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
      maxAge: 1 * 24 * 60 * 60 * 1000, // 1 day
    });

    // 9. Send response
    return res.status(200).json({
      success: true,
      message: "Login successful",
      accessToken,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function RefreshToken(req, res) {
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    return res
      .status(401)
      .json({ success: false, message: "Refresh token not found" });
  }

  const decoded = jwt.verify(refreshToken, config.JWT_SECRET);

  const refreshTokenHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const session = await sessionModel.findOne({
    refreshTokenHash,
    revoked: false,
  });

  if (!session) {
    return res.status(401).json({
      message: "Invalid refresh Token",
    });
  }

  const accessToken = jwt.sign({ id: decoded.id }, config.JWT_SECRET, {
    expiresIn: "15min",
  });

  const newRefreshToken = jwt.sign({ id: decoded.id }, config.JWT_SECRET, {
    expiresIn: "1d",
  });

  const newRefreshTokenHash = crypto
    .createHash("sha256")
    .update(newRefreshToken)
    .digest("hex");

  session.refreshTokenHash = newRefreshTokenHash;
  await session.save();

  res.cookie("refreshToken", newRefreshToken, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/",
    maxAge: 1 * 24 * 60 * 60 * 1000, //  1 day
  });

  return res.status(200).json({
    success: true,
    message: "Access Token Refreshed Successfully",
    accessToken,
  });
}

export const sendResetPasswordOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "email is required" });
    }

    const user = await userModel.findOne({ email });

    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "User Not Found" });
    }

    // Generate OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));

    // Save OTP and expiry
    user.resetOtp = otp;
    user.resetOtpExpireAt = Date.now() + 30 * 60 * 1000;

    await user.save();

    // Send verification email

    const mailOptions = {
      to: email,
      subject: "Password Reset OTP",
      html: sendotpEmail(otp, user.username),
    };

    await sendEmail(mailOptions.to, mailOptions.subject, mailOptions.html);

    return res.status(200).json({
      success: true,
      message: " Otp send to your email",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resetPassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;

  try {
    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, OTP and new password are required",
      });
    }

    // Check minimum password length
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    const user = await userModel.findOne({ email });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (!user.resetOtp || user.resetOtp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    if (user.resetOtpExpireAt < Date.now()) {
      return res.status(410).json({ success: false, message: " OTP Expires" });
    }

    const hashedPassword = crypto
      .createHash("sha256")
      .update(newPassword)
      .digest("hex");

    user.password = hashedPassword;
    user.resetOtp = "";
    user.resetOtpExpireAt = 0;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password has been Reset Successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const ResendOtp = async (req, res) => {
  const { email, purpose } = req.body;

  const allowedPurposes = ["verifyEmail", "resetPassword"];

  if (!allowedPurposes.includes(purpose) || !email) {
    return res.status(400).json({
      success: false,
      message: "Invalid request",
    });
  }

  try {
    const user = await userModel.findOne({
      email: email.toLowerCase().trim(),
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check whether this OTP purpose is still applicable.
    if (purpose === "verifyEmail" && user.isAccountVerified) {
      return res.status(409).json({
        success: false,
        message: "Account already verified",
      });
    }

    // if (purpose === "resetPassword" && !user.resetOtp) {
    //   // Optional: adapt this check to your reset-flow design.
    // }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const expiry = Date.now() + 10 * 60 * 1000;

    if (purpose === "verifyEmail") {
      user.verifyOtp = otp;
      user.verifyOtpExpireAt = expiry;
    } else {
      user.resetOtp = otp;
      user.resetOtpExpireAt = expiry;
    }

    await user.save();

    // Send  email
    const isEmailVerification = purpose === "verifyEmail";

    const mailOptions = {
      to: email,
      subject: isEmailVerification
        ? "Verify Your Certi Chain Account"
        : "Reset Your Certi Chain Password",
      html: sendotpEmail(otp, user.username),
    };

    await sendEmail(mailOptions.to, mailOptions.subject, mailOptions.html);

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export async function Logout(req, res) {
  try {
    const refreshToken = req.cookies.refreshToken;

    console.log("Refresh Token" + refreshToken);

    if (!refreshToken) {
      return res
        .status(400)
        .json({ success: false, message: "Refresh Token not found" });
    }

    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    const session = await sessionModel.findOne({
      refreshTokenHash,
      revoked: false,
    });

    if (!session) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid Refresh Token" });
    }

    session.revoked = true;
    session.loggedOutAt = new Date();
    await session.save();

    res.clearCookie("refreshToken");

    return res
      .status(200)
      .json({ success: true, message: "Logged out Successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}
// to be seen
export async function LogoutAll(req, res) {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res
      .status(400)
      .json({ success: false, message: "Referesh token not found" });
  }

  const decoded = jwt.verify(refreshToken, config.JWT_SECRET);

  await sessionModel.updateMany(
    {
      user: decoded.id,
      revoked: false,
    },
    { revoked: true },
  );

  res.clearCookie("refreshToken");

  res
    .status(200)
    .json({ success: true, message: "Logged out from all Devices" });
}
// get user details using refresh token
export async function GetMe(req, res) {
  // Get Access token
  const token = req.headers.authorization?.split(" ")[1];

  // Check if Access token exists
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Token Not Provided" });
  }

  // Verify Token
  const decoded = jwt.verify(token, config.JWT_SECRET);

  // Find user
  const user = await userModel.findById(decoded.id);

  // Return if user doesn't Exists
  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  // Send Response
  res.status(200).json({
    success: true,
    message: "User Fetched Succesfully",
    user: {
      usertype: user.usertype,
      username: user.username,
      email: user.email,
    },
  });
}
