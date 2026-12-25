
import express from "express";
import mongoose from "mongoose";
import protect from "../middleware/authmiddleware.js";
import Pharmacy from "../models/pharmacy.js";
import Inventory from "../models/Inventory.js";
import Prescription from "../models/prescription.js";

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
// Get prescriptions assigned to the logged-in pharmacy
router.get("/prescriptions", checkPharmacyRole, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findOne({
      owner: req.user.userId,
    });

    if (!pharmacy) {
      return res.status(404).json({
        success: false,
        message: "Pharmacy profile not found.",
      });
    }

    const prescriptions = await Prescription.find({
      pharmacy: pharmacy._id,
    })
      .select("-filePath")
      .populate("patient", "name email phone")
      .populate("reviewedBy", "name")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      prescriptions,
    });
  } catch (error) {
    console.error("Pharmacy prescriptions fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch prescription requests.",
    });
  }
});


// Approve or reject a prescription assigned to this pharmacy
router.patch(
  "/prescriptions/:id/status",
  checkPharmacyRole,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status, reviewNote = "" } = req.body || {};

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid prescription ID.",
        });
      }

      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be approved or rejected.",
        });
      }

      if (
        typeof reviewNote !== "string" ||
        reviewNote.length > 500
      ) {
        return res.status(400).json({
          success: false,
          message: "Review note must be a string of maximum 500 characters.",
        });
      }

      const pharmacy = await Pharmacy.findOne({
        owner: req.user.userId,
      });

      if (!pharmacy) {
        return res.status(404).json({
          success: false,
          message: "Pharmacy profile not found.",
        });
      }

      const prescription = await Prescription.findOneAndUpdate(
        {
          _id: id,
          pharmacy: pharmacy._id,
          status: "pending",
        },
        {
          $set: {
            status,
            reviewedBy: req.user.userId,
            reviewNote: reviewNote.trim(),
            reviewedAt: new Date(),
          },
        },
        {
          new: true,
          runValidators: true,
        }
      )
        .populate("patient", "name email phone")
        .populate("pharmacy", "pharmacyName city")
        .populate("reviewedBy", "name");

      if (!prescription) {
        return res.status(404).json({
          success: false,
          message: "Prescription not found or is no longer pending.",
        });
      }

      return res.status(200).json({
        success: true,
        message: `Prescription ${status} successfully.`,
        prescription,
      });
    } catch (error) {
      console.error("Pharmacy prescription review error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to update prescription status.",
      });
    }
  }
);

export default router;
