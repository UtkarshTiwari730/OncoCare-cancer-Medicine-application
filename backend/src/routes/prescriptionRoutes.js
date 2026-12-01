
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";

import Prescription from "../models/Prescription.js";
//import { protect } from "../middleware/authmiddleware.js";
import protect from "../middleware/authmiddleware.js";

const router = express.Router();

router.use(protect);

const uploadDirectory = path.resolve("src/uploads");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${extension}`);
  },
});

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

// POST /api/prescriptions/upload
router.post("/upload", (req, res, next) => {
  if (req.user.role !== "patient") {
    return res.status(403).json({
      success: false,
      message: "Only patients can upload prescriptions.",
    });
  }

  next();
}, upload.single("prescription"), async (req, res) => {
  let savedFilePath;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a prescription file.",
      });
    }

    savedFilePath = req.file.path;

    const prescription = await Prescription.create({
      patient: req.user.userId,
      fileName: req.file.originalname,
      filePath: req.file.filename,
      fileType: req.file.mimetype,
    });

    return res.status(201).json({
      success: true,
      message: "Prescription uploaded successfully. Awaiting review.",
      prescription: {
        id: prescription._id,
        fileName: prescription.fileName,
        status: prescription.status,
        createdAt: prescription.createdAt,
      },
    });
  } catch (error) {
    if (savedFilePath) {
      fs.unlink(savedFilePath, () => {});
    }

    console.error("Prescription upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to upload prescription.",
    });
  }
});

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

export default router;
