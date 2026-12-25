
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";

import Prescription from "../models/prescription.js";
import Pharmacy from "../models/pharmacy.js";
import protect from "../middleware/authmiddleware.js"
import mongoose from "mongoose";;

const router = express.Router();

// Protect all prescription routes.
router.use(protect);

const uploadDirectory = path.resolve("src/uploads");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

// Secure file storage.
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${extension}`);
  },
});

// Allowed MIME types and extensions.
const allowedTypes = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const expectedExtension = allowedTypes[file.mimetype];

    if (!expectedExtension || extension !== expectedExtension) {
      return cb(new Error("Only PDF, JPG and PNG files are allowed."));
    }

    cb(null, true);
  },
});

// Verify actual file signature, not just extension or MIME type.
async function validateFileSignature(filePath, mimetype) {
  const fileHandle = await fs.promises.open(filePath, "r");

  try {
    const buffer = Buffer.alloc(8);
    const { bytesRead } = await fileHandle.read(buffer, 0, 8, 0);

    if (mimetype === "application/pdf") {
      return buffer.subarray(0, 5).toString() === "%PDF-";
    }

    if (mimetype === "image/jpeg") {
      return (
        bytesRead >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );
    }

    if (mimetype === "image/png") {
      return buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      );
    }

    return false;
  } finally {
    await fileHandle.close();
  }
}

// Safely handle Multer errors.
const handlePrescriptionUpload = (req, res, next) => {
  upload.single("prescription")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message:
          error instanceof multer.MulterError &&
          error.code === "LIMIT_FILE_SIZE"
            ? "File size must not exceed 5 MB."
            : error.message || "Invalid prescription upload.",
      });
    }

    next();
  });
};


// POST /api/prescriptions/upload
router.post(
  "/upload",
  (req, res, next) => {
    if (req.user.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can upload prescriptions.",
      });
    }

    next();
  },
  handlePrescriptionUpload,
  async (req, res) => {
    let savedFilePath;

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a prescription file.",
        });
      }

      savedFilePath = req.file.path;

      // Verify actual file content.
      const isValidFile = await validateFileSignature(
        savedFilePath,
        req.file.mimetype
      );

      if (!isValidFile) {
        await fs.promises.unlink(savedFilePath).catch(() => {});

        return res.status(400).json({
          success: false,
          message:
            "Invalid file content. Please upload a valid PDF, JPG or PNG.",
        });
      }

      const { pharmacyId, resubmittedFrom } = req.body;

      if (!pharmacyId || !/^[0-9a-fA-F]{24}$/.test(pharmacyId)) {
        await fs.promises.unlink(savedFilePath).catch(() => {});

        return res.status(400).json({
          success: false,
          message: "Please select a valid pharmacy.",
        });
      }

      const pharmacy = await Pharmacy.findById(pharmacyId);

      if (!pharmacy) {
        await fs.promises.unlink(savedFilePath).catch(() => {});

        return res.status(404).json({
          success: false,
          message: "Selected pharmacy not found.",
        });
      }

      // Validate corrected prescription, if this is a re-upload.
      let previousPrescription = null;

      if (resubmittedFrom) {
        if (!mongoose.Types.ObjectId.isValid(resubmittedFrom)) {
          await fs.promises.unlink(savedFilePath).catch(() => {});

          return res.status(400).json({
            success: false,
            message: "Invalid previous prescription ID.",
          });
        }

        previousPrescription = await Prescription.findOne({
          _id: resubmittedFrom,
          patient: req.user.userId,
          status: "rejected",
        });

        if (!previousPrescription) {
          await fs.promises.unlink(savedFilePath).catch(() => {});

          return res.status(404).json({
            success: false,
            message:
              "Rejected prescription not found or not eligible for re-upload.",
          });
        }

        if (
          previousPrescription.pharmacy.toString() !==
          pharmacy._id.toString()
        ) {
          await fs.promises.unlink(savedFilePath).catch(() => {});

          return res.status(400).json({
            success: false,
            message:
              "Please select the same pharmacy as the rejected prescription.",
          });
        }
      }

      const prescriptionData = {
        patient: req.user.userId,
        pharmacy: pharmacy._id,
        fileName: req.file.originalname,
        filePath: req.file.filename,
        fileType: req.file.mimetype,
      };

      if (previousPrescription) {
        prescriptionData.resubmittedFrom = previousPrescription._id;
      }

      const prescription = await Prescription.create(prescriptionData);

      // File is now successfully saved and referenced in MongoDB.
      savedFilePath = null;

      return res.status(201).json({
        success: true,
        message: previousPrescription
          ? "Corrected prescription uploaded successfully. Awaiting pharmacy review."
          : "Prescription uploaded successfully. Awaiting pharmacy review.",
        prescription: {
          id: prescription._id,
          pharmacy: pharmacy.pharmacyName,
          fileName: prescription.fileName,
          status: prescription.status,
          resubmittedFrom: prescription.resubmittedFrom || null,
          createdAt: prescription.createdAt,
        },
      });
    } catch (error) {
      if (savedFilePath) {
        await fs.promises.unlink(savedFilePath).catch(() => {});
      }

      console.error("Prescription upload error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to upload prescription.",
      });
    }
  }
);



// GET /api/prescriptions/my
router.get("/my", async (req, res) => {
  try {
    if (req.user.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can view their prescriptions.",
      });
    }

    const prescriptions = await Prescription.find({
      patient: req.user.userId,
    })
      .select("-filePath")
        .populate("pharmacy", "pharmacyName city")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: prescriptions.length,
      prescriptions,
    });
  } catch (error) {
    console.error("Prescription history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch prescriptions.",
    });
  }
});


// View an uploaded prescription document securely
router.get("/:id/file", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid prescription ID.",
      });
    }

    const prescription = await Prescription.findById(id).select(
      "patient pharmacy filePath fileType fileName"
    );

    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: "Prescription not found.",
      });
    }

    const userId = req.user.userId;
    let authorized = false;

    // Patient can view their own prescription
    if (req.user.role === "patient") {
      authorized =
        prescription.patient.toString() === userId.toString();
    }

    // Only the assigned pharmacy can view it
    else if (req.user.role === "pharmacy") {
      const pharmacy = await Pharmacy.findOne({
        owner: userId,
      });

      authorized =
        pharmacy &&
        prescription.pharmacy.toString() === pharmacy._id.toString();
    }

    // Admin can view prescriptions
    else if (req.user.role === "admin") {
      authorized = true;
    }

    if (!authorized) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this prescription.",
      });
    }

    const safeFileName = path.basename(prescription.filePath);
    const filePath = path.join(uploadDirectory, safeFileName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: "Prescription document is unavailable.",
      });
    }

    res.setHeader("Content-Type", prescription.fileType);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${safeFileName}"`
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");

    return res.sendFile(filePath);
  } catch (error) {
    console.error("Prescription document viewing error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to open prescription document.",
    });
  }
});




export default router;
