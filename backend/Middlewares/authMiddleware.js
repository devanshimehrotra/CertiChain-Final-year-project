import jwt from "jsonwebtoken";
import User from "../Models/userModel.js";
import { request } from "express";

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader)
    return res.status(401).json({ message: "No Token Provided" });

  try {
    const token = authHeader.split(" ")[1];
    console.log("Verify Token from backend", token);

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
      if (err) {
        return res.status(403).json({ message: "Invalid Token", error: err });
      }

      console.log("from verify token", user);
      req.user = user;
      next();
    });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const authMiddleware = async (req, res, next) => {
  try {
    // 1. Get access token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access token is required",
      });
    }

    const token = authHeader.split(" ")[1];

    // 2. Verify access token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Find user from decoded token
    const user = await User.findById(decoded.id).select("-password ");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    // 4. Attach user details to request
    req.user = {
      _id: user._id,
      email: user.email,
      username: user.username,
      usertype: user.usertype,
    };

    // 5. Continue to controller
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const checkUserType = (...allowedUserTypes) => {
  return (req, res, next) => {
    try {
      // Check whether authentication middleware has attached a user
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      // Check user type
      if (!allowedUserTypes.includes(req.user.usertype)) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to access this resource",
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };
};
