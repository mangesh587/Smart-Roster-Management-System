
import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import Brand from "./models/Brand.js";

import employeeRoutes from "./routes/employees.js";
import brandRoutes from "./routes/brands.js";
import rosterRoutes from "./routes/rosters.js";
import holidayRoutes from "./routes/holidays.js";

import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL?.split(",") || "http://localhost:5173"
}));

app.use(express.json());

// HEALTH CHECK
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "DataStraw Roster API"
  });
});

// API ROUTES
app.use("/api/employees", employeeRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/rosters", rosterRoutes);
app.use("/api/holidays", holidayRoutes);

// ERROR HANDLING
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB connected");

    app.listen(PORT, () => {
      console.log(`API running at http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });
