import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { fileURLToPath } from "url";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import medicineRoutes from "./routes/medicineRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import pharmacyRoutes from "./routes/pharmacyRoutes.js";
import prescriptionRoutes from "./routes/prescriptionRoutes.js";
import medicineRequestRoutes from "./routes/medicineRequestRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";

import adminRoutes from "./routes/adminRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

//startServer();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "API is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/pharmacy", pharmacyRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/medicine-requests", medicineRequestRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "Not found." });
});

// Serve the built frontend; client-side routes fall back to index.html.
const frontendDist = fileURLToPath(
  new URL("../../frontend/dist", import.meta.url)
);
app.use(express.static(frontendDist));
app.use((req, res, next) => {
  if (req.method !== "GET") return next();
  res.sendFile("index.html", { root: frontendDist });
});

// Errors thrown before a route handles them (bad uploads, bad JSON).
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error("REQUEST ERROR:", error.message);
  const tooLarge = error.code === "LIMIT_FILE_SIZE";
  const status = error.status || (error.name === "MulterError" ? 400 : 500);
  res.status(status).json({
    success: false,
    message: tooLarge
      ? "File size must not exceed 5 MB."
      : status < 500 ? error.message : "Something went wrong.",
  });
});


const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`OncoCare API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();