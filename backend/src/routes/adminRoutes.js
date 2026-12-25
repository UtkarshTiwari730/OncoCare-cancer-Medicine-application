
import express from "express";
import { protect } from "../middleware/authmiddleware.js";
import mongoose from "mongoose";
import User from "../models/user.js";
import Medicine from "../models/medicine.js";
//import Prescription from "../models/Prescription.js";
import Prescription from "../models/prescription.js";
import Order from "../models/order.js";
import Pharmacy from "../models/pharmacy.js";
import Notification from "../models/Notification.js";
import restock from "../services/restock.js";
//import Medicine from "../models/medicine.js";

const router = express.Router();

// Protect all admin routes
router.use(protect);

// Allow only admin accounts
router.use((req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin only.",
    });
  }

  next();
});

// Admin dashboard test route
router.get("/dashboard", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to OncoCare Admin Dashboard",
  });
});

// Admin dashboard statistics
router.get("/dashboard/stats", async (req, res) => {
  try {
    const [
      totalPatients,
      totalPharmacies,
      totalMedicines,
      totalOrders,
    ] = await Promise.all([
      User.countDocuments({ role: "patient" }),
      User.countDocuments({ role: "pharmacy" }),
      Medicine.countDocuments({ isActive: true }),
      Order.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalPatients,
        totalPharmacies,
        totalMedicines,
        totalOrders,
      },
    });
  } catch (error) {
    console.error("Admin statistics error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard statistics.",
    });
  }
});


// Get all registered patients
router.get("/patients", async (req, res) => {
  try {
    const patients = await User.find({
      role: "patient",
    })
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      totalPatients: patients.length,
      patients,
    });

  } catch (error) {
    console.error("Fetch patients error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch patients.",
    });
  }
});

// Search patients by name or email
router.get("/patients/search", async (req, res) => {
  try {
    const search = req.query.q?.trim();

    if (!search) {
      return res.status(400).json({
        success: false,
        message: "Please enter a search term.",
      });
    }

    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const patients = await User.find({
      role: "patient",
      $or: [
        { name: { $regex: safeSearch, $options: "i" } },
        { email: { $regex: safeSearch, $options: "i" } },
      ],
    })
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      totalPatients: patients.length,
      patients,
    });
  } catch (error) {
    console.error("Patient search error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to search patients.",
    });
  }
});

// Get individual patient details
router.get("/patients/:id", async (req, res) => {
  try {
    const patient = await User.findOne({
      _id: req.params.id,
      role: "patient",
    }).select("-password");

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found.",
      });
    }

    res.status(200).json({
      success: true,
      patient,
    });
  } catch (error) {
    console.error("Patient details error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid patient ID.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to fetch patient details.",
    });
  }
});

// Activate or deactivate a patient account
router.patch("/patients/:id/status", async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    const patient = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "patient",
      },
      {
        $set: { isActive },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: isActive
        ? "Patient account activated successfully."
        : "Patient account deactivated successfully.",
      patient,
    });
  } catch (error) {
    console.error("Patient status update error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid patient ID.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update patient status.",
    });
  }
});

// Get all registered pharmacies
router.get("/pharmacies", async (req, res) => {
  try {
    const pharmacies = await Pharmacy.find()
      .populate("owner", "name email phone isActive")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      totalPharmacies: pharmacies.length,
      pharmacies,
    });
  } catch (error) {
    console.error("Fetch pharmacies error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch pharmacies.",
    });
  }
});

// Search pharmacies by name, city or email

// Search pharmacies by name, city, address or owner email
router.get("/pharmacies/search", async (req, res) => {
  try {
    const search = req.query.q?.trim();

    if (!search) {
      return res.status(400).json({
        success: false,
        message: "Please enter a search term.",
      });
    }

    // Safely escape search characters
    const escapedSearch = search.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const searchRegex = new RegExp(escapedSearch, "i");

    // Find pharmacy owners matching email
    const matchingOwners = await User.find({
      role: "pharmacy",
      email: searchRegex,
    }).select("_id");

    const ownerIds = matchingOwners.map(
      (owner) => owner._id
    );

    // Search pharmacy records
    const pharmacies = await Pharmacy.find({
      $or: [
        { pharmacyName: searchRegex },
        { city: searchRegex },
        { address: searchRegex },
        { owner: { $in: ownerIds } },
      ],
    })
      .populate("owner", "name email phone isActive")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      totalPharmacies: pharmacies.length,
      pharmacies,
    });
  } catch (error) {
    console.error("Pharmacy search error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to search pharmacies.",
    });
  }
});
// Get individual pharmacy details
router.get("/pharmacies/:id", async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.params.id)
      .populate("owner", "name email phone isActive createdAt");

    if (!pharmacy) {
      return res.status(404).json({
        success: false,
        message: "Pharmacy not found.",
      });
    }

    res.status(200).json({
      success: true,
      pharmacy,
    });
  } catch (error) {
    console.error("Pharmacy details error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid pharmacy ID.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to fetch pharmacy details.",
    });
  }
});
// Verify or unverify a pharmacy
router.patch("/pharmacies/:id/verification", async (req, res) => {
  try {
    const { verified } = req.body;

    if (typeof verified !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "verified must be true or false.",
      });
    }

    const pharmacy = await Pharmacy.findByIdAndUpdate(
      req.params.id,
      {
        $set: { verified },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("owner", "name email phone isActive");

    if (!pharmacy) {
      return res.status(404).json({
        success: false,
        message: "Pharmacy not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: verified
        ? "Pharmacy verified successfully."
        : "Pharmacy verification removed successfully.",
      pharmacy,
    });
  } catch (error) {
    console.error("Pharmacy verification error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid pharmacy ID.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update pharmacy verification.",
    });
  }
});
// Activate or deactivate a pharmacy account
router.patch("/pharmacies/:id/status", async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    const pharmacy = await Pharmacy.findById(req.params.id);

    if (!pharmacy) {
      return res.status(404).json({
        success: false,
        message: "Pharmacy not found.",
      });
    }

    const owner = await User.findOneAndUpdate(
      {
        _id: pharmacy.owner,
        role: "pharmacy",
      },
      {
        $set: { isActive },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: "Pharmacy owner account not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: isActive
        ? "Pharmacy account activated successfully."
        : "Pharmacy account deactivated successfully.",
      pharmacy: {
        ...pharmacy.toObject(),
        owner,
      },
    });
  } catch (error) {
    console.error("Pharmacy status update error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid pharmacy ID.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update pharmacy account status.",
    });
  }
});
// GET ALL MEDICINES - ADMIN
router.get("/medicines", async (req, res) => {
  try {
    const medicines = await Medicine.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: medicines.length,
      medicines,
    });
  } catch (error) {
    console.error("Admin get medicines error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch medicines",
    });
  }
});
// SEARCH MEDICINES - ADMIN
router.get("/medicines/search", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();

    if (!q) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    if (q.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search query is too long",
      });
    }

    const safeQuery = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const medicines = await Medicine.find({
      $or: [
        { name: { $regex: safeQuery, $options: "i" } },
        { genericName: { $regex: safeQuery, $options: "i" } },
        { brandName: { $regex: safeQuery, $options: "i" } },
        { activeIngredient: { $regex: safeQuery, $options: "i" } },
      ],
    })
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: medicines.length,
      medicines,
    });
  } catch (error) {
    console.error("Admin medicine search error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to search medicines",
    });
  }
});// GET INDIVIDUAL MEDICINE DETAILS - ADMIN
router.get("/medicines/:id", async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID",
      });
    }

    const medicine = await Medicine.findById(req.params.id).lean();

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
    console.error("Admin medicine details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch medicine details",
    });
  }
});

// CREATE MEDICINE - ADMIN
router.post("/medicines", async (req, res) => {
  try {
    const {
      name,
      genericName,
      brandName,
      activeIngredient,
      strength,
      dosageForm,
      manufacturer,
      category,
      description,
      prescriptionRequired,
      imageUrl,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Medicine name is required",
      });
    }

    const medicine = await Medicine.create({
      name: name.trim(),
      genericName,
      brandName,
      activeIngredient,
      strength,
      dosageForm,
      manufacturer,
      category,
      description,
      prescriptionRequired,
      imageUrl,
    });

    return res.status(201).json({
      success: true,
      message: "Medicine created successfully",
      medicine,
    });
  } catch (error) {
    console.error("Admin create medicine error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create medicine",
    });
  }
});
// UPDATE MEDICINE - ADMIN

router.put("/medicines/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID",
      });
    }

    // Allow only approved medicine fields
    const allowedFields = [
      "name",
      "genericName",
      "brandName",
      "activeIngredient",
      "strength",
      "dosageForm",
      "manufacturer",
      "category",
      "description",
      "prescriptionRequired",
      "imageUrl",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid medicine fields provided.",
      });
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, "name")
    ) {
      if (
        typeof updates.name !== "string" ||
        !updates.name.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Medicine name cannot be empty.",
        });
      }

      updates.name = updates.name.trim();
    }

    if (
      Object.prototype.hasOwnProperty.call(
        updates,
        "prescriptionRequired"
      ) &&
      typeof updates.prescriptionRequired !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "prescriptionRequired must be true or false.",
      });
    }

    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Medicine updated successfully",
      medicine,
    });
  } catch (error) {
    console.error("Admin update medicine error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update medicine",
    });
  }
});


// DEACTIVATE MEDICINE - ADMIN
router.delete("/medicines/:id", async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID",
      });
    }

    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Medicine deactivated successfully",
      medicine,
    });
  } catch (error) {
    console.error("Admin deactivate medicine error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to deactivate medicine",
    });
  }
});
// REACTIVATE MEDICINE - ADMIN
router.patch("/medicines/:id/status", async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID",
      });
    }

    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      { isActive },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Medicine activated successfully"
        : "Medicine deactivated successfully",
      medicine,
    });
  } catch (error) {
    console.error("Admin medicine status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update medicine status",
    });
  }
});

router.get("/orders/search", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();

    if (!q) {
      return res.status(400).json({
        success: false,
        message: "Please enter a search value",
      });
    }

    if (q.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search value is too long",
      });
    }

    // Escape special regex characters
    const escapedQuery = q.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const searchRegex = new RegExp(escapedQuery, "i");

    const orders = await Order.find()
      .populate("patient", "name email phone")
      .populate("items.medicine", "name strength")
      .populate("items.pharmacy", "pharmacyName city")
      .sort({ createdAt: -1 });

    const filteredOrders = orders.filter((order) => {
      return (
        order._id.toString().includes(q) ||
        searchRegex.test(order.patient?.name || "") ||
        searchRegex.test(order.patient?.email || "") ||
        searchRegex.test(order.status || "") ||
        order.items.some((item) =>
          searchRegex.test(item.medicine?.name || "") ||
          searchRegex.test(item.pharmacy?.pharmacyName || "")
        )
      );
    });

    return res.status(200).json({
      success: true,
      count: filteredOrders.length,
      orders: filteredOrders,
    });
  } catch (error) {
    console.error("Admin order search error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to search orders",
    });
  }
});


// ===============================
// ADMIN - GET ALL ORDERS
// ===============================

router.get("/orders", async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("patient", "name email phone")
      .populate("items.medicine", "name strength")
      .populate("items.pharmacy", "pharmacyName city")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
     
    });
  }
});

// ===============================
// ADMIN - GET ORDER DETAILS
// ===============================

router.get("/orders/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findById(id)
      .populate("patient", "name email phone")
      .populate("items.medicine", "name strength brandName")
      .populate("items.pharmacy", "pharmacyName phone address city");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      order,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch order details",
     
    });
  }
});
// ===============================
// ADMIN - UPDATE ORDER STATUS
// ===============================

router.patch("/orders/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.status === status) {
      return res.status(200).json({ success: true, message: "Order status unchanged", order });
    }

    // Its stock has already been returned, so it cannot be reopened.
    if (order.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "A cancelled order cannot be reopened",
      });
    }

    const message =
      status === "pending"
        ? "Your order is pending."
        : status === "processing"
          ? "Your order is now being prepared."
          : `Your order has been ${status}.`;

    order.status = status;
    order.trackingHistory.push({ status, message, updatedBy: req.user.userId });
    await order.save();

    if (status === "cancelled") await restock(order);

    if (status !== "pending") {
      await Notification.create({
        patient: order.patient,
        order: order._id,
        message,
        type: status,
      });
    }

    await order.populate([
      { path: "patient", select: "name email phone" },
      { path: "items.medicine", select: "name strength brandName" },
      { path: "items.pharmacy", select: "pharmacyName phone address city" },
    ]);

    res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update order status",
      
    });
  }
});

router.get("/prescriptions/search", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();

    if (!q) {
      return res.status(400).json({
        success: false,
        message: "Please enter a search value",
      });
    }

    if (q.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search value is too long",
      });
    }

    // Escape special regex characters
    const escapedQuery = q.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const searchRegex = new RegExp(escapedQuery, "i");

    const prescriptions = await Prescription.find()
      .populate("patient", "name email phone")
      .populate("pharmacy", "pharmacyName city")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });

    const filteredPrescriptions = prescriptions.filter(
      (prescription) => {
        return (
          prescription._id.toString().includes(q) ||
          searchRegex.test(prescription.patient?.name || "") ||
          searchRegex.test(prescription.patient?.email || "") ||
          searchRegex.test(prescription.pharmacy?.pharmacyName || "") ||
          searchRegex.test(prescription.status || "") ||
          searchRegex.test(prescription.fileName || "")
        );
      }
    );

    return res.status(200).json({
      success: true,
      count: filteredPrescriptions.length,
      prescriptions: filteredPrescriptions,
    });
  } catch (error) {
    console.error("Admin prescription search error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to search prescriptions",
    });
  }
});

// ===============================
// ADMIN - GET ALL PRESCRIPTIONS
// ===============================

router.get("/prescriptions", async (req, res) => {
  try {
    const prescriptions = await Prescription.find()
      .populate("patient", "name email phone")
      .populate("pharmacy", "pharmacyName city")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: prescriptions.length,
      prescriptions,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch prescriptions",
      error: error.message,
    });
  }
});
// ===============================
// ADMIN - GET PRESCRIPTION DETAILS
// ===============================

router.get("/prescriptions/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid prescription ID",
      });
    }

    const prescription = await Prescription.findById(id)
      .populate("patient", "name email phone")
      .populate("pharmacy", "pharmacyName phone address city")
      .populate("reviewedBy", "name email");

    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: "Prescription not found",
      });
    }

    res.status(200).json({
      success: true,
      prescription,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch prescription details",
      error: error.message,
    });
  }
});

// ===============================
// ADMIN - UPDATE PRESCRIPTION STATUS
// ===============================

router.patch("/prescriptions/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewNote = "" } = req.body;

    const allowedStatuses = ["approved", "rejected"];

    // Validate prescription ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid prescription ID.",
      });
    }

    // Validate status
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected.",
      });
    }

    // Validate review note
    if (
      typeof reviewNote !== "string" ||
      reviewNote.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Review note must be a string of maximum 500 characters.",
      });
    }

    // Get admin ID from authenticated user
    const reviewerId =
      req.user?._id ||
      req.user?.userId ||
      req.user?.id;

    if (!mongoose.Types.ObjectId.isValid(reviewerId)) {
      return res.status(401).json({
        success: false,
        message: "Unable to identify the admin reviewer.",
      });
    }

    // Update only review fields.
    // This avoids validating unrelated legacy fields
    // such as a missing pharmacy reference.
    const prescription = await Prescription.findByIdAndUpdate(
      id,
      {
        $set: {
          status,
          reviewedBy: reviewerId,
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
      .populate("reviewedBy", "name email");

    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: "Prescription not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Prescription ${status} successfully.`,
      prescription,
    });

  } catch (error) {
    console.error("Admin prescription status update error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update prescription status.",
    
    });
  }
});


export default router;
