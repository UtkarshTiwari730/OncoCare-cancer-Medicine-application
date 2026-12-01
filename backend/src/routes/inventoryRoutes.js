
import express from "express";
import mongoose from "mongoose";
import protect from "../middleware/authmiddleware.js";
import Inventory from "../models/Inventory.js";
import Medicine from "../models/medicine.js";
import Pharmacy from "../models/pharmacy.js";

const router = express.Router();

// Every inventory route requires login
router.use(protect);

// GET: View the logged-in pharmacy's inventory
router.get("/", async (req, res) => {
  try {
    if (req.user.role !== "pharmacy") {
      return res.status(403).json({
        success: false,
        message: "Only pharmacy accounts can manage inventory",
      });
    }

    const pharmacy = await Pharmacy.findOne({
      owner: req.user.userId,
    });

    if (!pharmacy) {
      return res.status(404).json({
        success: false,
        message: "Pharmacy profile not found. Create your pharmacy profile first.",
      });
    }

    const inventory = await Inventory.find({
      pharmacy: pharmacy._id,
    }).populate("medicine", "name genericName brandName strength dosageForm");

    return res.json({
      success: true,
      count: inventory.length,
      inventory,
    });
  } catch (error) {
    console.error("GET INVENTORY ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load inventory",
    });
  }
});

// POST: Add or update a medicine's stock and price
router.post("/", async (req, res) => {
  try {
    if (req.user.role !== "pharmacy") {
      return res.status(403).json({
        success: false,
        message: "Only pharmacy accounts can update inventory",
      });
    }

    const { medicineId, price, stockQuantity } = req.body;

    if (
      !mongoose.isValidObjectId(medicineId) ||
      price === undefined ||
      stockQuantity === undefined ||
      price === null ||
      stockQuantity === null ||
      price === "" ||
      stockQuantity === "" ||
      !Number.isFinite(Number(price)) ||
      !Number.isInteger(Number(stockQuantity)) ||
      Number(price) < 0 ||
      Number(stockQuantity) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid medicineId, non-negative price and whole-number stock quantity",
      });
    }

    const pharmacy = await Pharmacy.findOne({
      owner: req.user.userId,
    });

    if (!pharmacy) {
      return res.status(404).json({
        success: false,
        message: "Pharmacy profile not found. Create your pharmacy profile first.",
      });
    }

    const medicine = await Medicine.findOne({
      _id: medicineId,
      isActive: true,
    });

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    const inventory = await Inventory.findOneAndUpdate(
      {
        pharmacy: pharmacy._id,
        medicine: medicine._id,
      },
      {
        $set: {
          price: Number(price),
          stockQuantity: Number(stockQuantity),
          isAvailable: Number(stockQuantity) > 0,
          lastUpdated: new Date(),
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).populate("medicine", "name genericName brandName strength dosageForm");

    return res.status(200).json({
      success: true,
      message: "Inventory saved successfully",
      inventory,
    });
  } catch (error) {
    console.error("SAVE INVENTORY ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Could not save inventory",
    });
  }
});

export default router;
