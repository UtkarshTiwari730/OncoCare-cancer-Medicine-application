
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";

import MedicineRequest from "../models/MedicineRequest.js";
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
      const error = new Error("Only PDF, JPG and PNG files are allowed.");
      error.status = 400;
      return cb(error);
    }

    cb(null, true);
  },
});

// POST /api/medicine-requests
router.post("/",
  (req, res, next) => {
    if (req.user.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can submit medicine requests.",
      });
    }

    next();
  },
  upload.single("prescription"),
  async (req, res) => {
    let savedFilePath;

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload your prescription photo or PDF.",
        });
      }

      savedFilePath = req.file.path;

      const medicineName = String(req.body.medicineName || "").trim();

      if (!medicineName || medicineName.length > 150) {
        fs.unlink(savedFilePath, () => {});

        return res.status(400).json({
          success: false,
          message: "Please enter a valid medicine name (maximum 150 characters).",
        });
      }

      const request = await MedicineRequest.create({
        patient: req.user.userId,
        medicineName,
        prescriptionFileName: req.file.originalname,
        prescriptionFilePath: req.file.filename,
        prescriptionFileType: req.file.mimetype,
      });

      return res.status(201).json({
        success: true,
        message: "Medicine request submitted successfully. Our team will aim to update you within 48 hours.",
        request: {
          id: request._id,
          medicineName: request.medicineName,
          status: request.status,
          targetUpdateBy: request.targetUpdateBy,
          createdAt: request.createdAt,
        },
      });
    } catch (error) {
      if (savedFilePath) {
        fs.unlink(savedFilePath, () => {});
      }

      console.error("Medicine request error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to submit medicine request.",
      });
    }
  }
);

export default router;

