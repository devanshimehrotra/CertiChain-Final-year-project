import express from "express";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";

// Routers
import authRouter from "./Routes/authRoutes.js";
import institutionRouter from "./Routes/institutionRoutes.js";
import studentRouter from "./Routes/studentRoutes.js";
import certificateRouter from "./Routes/certificateRoutes.js";

import adminRouter from "./Routes/adminRoutes.js";
import walletRouter from "./Routes/walletRoutes.js";

const app = express();

const allowedOrigins = [
  "http://localhost:5174",
  "http://localhost:5173",
  "http://localhost:3000",
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",") : []),
];

// MIDDLEWARES

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (like mobile apps, curl, postman)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Alternatively allow all or specify
    },
    credentials: true,
  }),
);

app.use(express.json());
app.use(morgan("dev"));
app.use(cookieParser());

// Root Health Check Endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Osirix Backend API is running successfully",
    timestamp: new Date().toISOString(),
  });
});

// API Endpoints
app.use("/api/auth", authRouter);
app.use("/api/institution", institutionRouter);
app.use("/api/students", studentRouter);
app.use("/api/certificates", certificateRouter);
app.use("/api/wallet", walletRouter);
app.use("/api/admin", adminRouter);

export default app;
