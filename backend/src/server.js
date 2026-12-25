import dotenv from "dotenv";
import express from "express";
import cors from "cors";
//import dotenv from "dotenv";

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

app.get("/", (req, res) => {
  res.send("OncoCare Backend is working!");
});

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