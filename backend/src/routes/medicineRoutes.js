
import express from "express";
import Medicine from "../models/medicine.js";
import Inventory from "../models/Inventory.js";
import "../models/pharmacy.js";

const router = express.Router();

// GET /api/medicines
// Get all active medicines
router.get("/", async (req, res) => {
  try {
    const medicines = await Medicine.find({ isActive: true })
      .sort({ name: 1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      count: medicines.length,
      medicines,
    });
  } catch (error) {
    console.error("Get medicines error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch medicines",
    });
  }
});

// GET /api/medicines/search?q=paracetamol
// Search medicines available at pharmacies
router.get("/search", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();

    if (q.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search query is too long",
      });
    }

    const medicineMatch = {
      isActive: true,
    };

    if (q) {
      const safeQuery = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      medicineMatch.$or = [
        { name: { $regex: safeQuery, $options: "i" } },
        { genericName: { $regex: safeQuery, $options: "i" } },
        { brandName: { $regex: safeQuery, $options: "i" } },
        { activeIngredient: { $regex: safeQuery, $options: "i" } },
      ];
    }

    const inventory = await Inventory.find({
      isAvailable: true,
      stockQuantity: { $gt: 0 },
    })
      .populate({
        path: "medicine",
        match: medicineMatch,
        select:
          "name genericName brandName activeIngredient strength dosageForm manufacturer category prescriptionRequired",
      })
      .populate({
        path: "pharmacy",
        select: "pharmacyName address city verified",
      })
      .lean();

    const results = inventory
      .filter((item) => item.medicine && item.pharmacy)
      .map((item) => ({
        medicine: item.medicine,
        pharmacy: item.pharmacy,
        price: item.price,
        stockQuantity: item.stockQuantity,
        isAvailable: item.isAvailable,
        lastUpdated: item.lastUpdated,
      }));

    return res.status(200).json({
      success: true,
      count: results.length,
      results,
    });
  } catch (error) {
    console.error("Medicine search error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to search medicines",
    });
  }
});

// GET /api/medicines/:id
// Get one medicine by MongoDB ID
router.get("/:id", async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID",
      });
    }

    const medicine = await Medicine.findOne({
      _id: req.params.id,
      isActive: true,
    }).lean();

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    return res.status(200).json({
      success: true,
      medicine,
    });
  } catch (error) {
    console.error("Get medicine error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch medicine",
    });
  }
});

export default router;

