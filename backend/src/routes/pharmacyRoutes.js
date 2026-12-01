
import express from "express";
import mongoose from "mongoose";
import protect from "../middleware/authmiddleware.js";
import Pharmacy from "../models/pharmacy.js";
import Inventory from "../models/Inventory.js";

const router = express.Router();

// All pharmacy routes require login
router.use(protect);

// Check pharmacy account role
const checkPharmacyRole = (req, res, next) => {
  if (req.user.role !== "pharmacy") {
    return res.status(403).json({
      success: false,
      message: "Only pharmacy accounts can access this feature",
    });
  }

  next();
};

// Check patient account role
const checkPatientRole = (req, res, next) => {
  if (req.user.role !== "patient") {
    return res.status(403).json({
      success: false,
      message: "Only patients can compare pharmacies",
    });
  }

  next();
};

// Compare pharmacies by medicine price and location
// GET /api/pharmacy/compare/:medicineId
router.get("/compare/:medicineId", checkPatientRole, async (req, res) => {
  try {
    const { medicineId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(medicineId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID",
      });
    }

    const inventory = await Inventory.find({
      medicine: medicineId,
      isAvailable: true,
      stockQuantity: { $gt: 0 },
    })
      .populate(
        "pharmacy",
        "pharmacyName phone address city verified"
      )
      .sort({ price: 1 })
      .lean();

    const pharmacies = inventory
      .filter((item) => item.pharmacy)
      .map((item) => ({
        pharmacyId: item.pharmacy._id,
        pharmacyName: item.pharmacy.pharmacyName,
        phone: item.pharmacy.phone,
        address: item.pharmacy.address,
        city: item.pharmacy.city,
        verified: item.pharmacy.verified,
        price: item.price,
        stockQuantity: item.stockQuantity,
        isAvailable: item.isAvailable,
      }));

    return res.status(200).json({
      success: true,
      count: pharmacies.length,
      pharmacies,
    });
  } catch (error) {
    console.error("PHARMACY COMPARISON ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not compare pharmacies",
    });
  }
});

// Create or update pharmacy profile
router.post("/profile", checkPharmacyRole, async (req, res) => {
  try {
    const { pharmacyName, phone, address, city } = req.body;

    if (
      !pharmacyName?.trim() ||
      !phone?.trim() ||
      !address?.trim() ||
      !city?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide pharmacy name, phone, address and city",
      });
    }

    let pharmacy = await Pharmacy.findOne({
      owner: req.user.userId,
    });

    if (pharmacy) {
      pharmacy.pharmacyName = pharmacyName.trim();
      pharmacy.phone = phone.trim();
      pharmacy.address = address.trim();
      pharmacy.city = city.trim();

      await pharmacy.save();
    } else {
      pharmacy = await Pharmacy.create({
        owner: req.user.userId,
        pharmacyName: pharmacyName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
      });
    }

    return res.status(200).json({
      success: true,
      message: "Pharmacy profile saved successfully",
      pharmacy,
    });
  } catch (error) {
    console.error("PHARMACY PROFILE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not save pharmacy profile",
    });
  }
});

// Get logged-in pharmacy profile
router.get("/profile", checkPharmacyRole, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findOne({
      owner: req.user.userId,
    });

    if (!pharmacy) {
      return res.status(404).json({
        success: false,
        message: "Pharmacy profile not found",
      });
    }

    return res.json({
      success: true,
      pharmacy,
    });
  } catch (error) {
    console.error("GET PHARMACY PROFILE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load pharmacy profile",
    });
  }
});

export default router;
