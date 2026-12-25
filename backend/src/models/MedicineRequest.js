
import mongoose from "mongoose";

const medicineRequestSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    medicineName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    prescriptionFileName: {
      type: String,
      required: true,
    },

    prescriptionFilePath: {
      type: String,
      required: true,
    },

    prescriptionFileType: {
      type: String,
      enum: ["application/pdf", "image/jpeg", "image/png"],
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "processing", "available", "unavailable"],
      default: "pending",
      index: true,
    },

    adminNote: {
      type: String,
      default: "",
      maxlength: 500,
    },

    targetUpdateBy: {
      type: Date,
      default: () => new Date(Date.now() + 48 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

const MedicineRequest =
  mongoose.models.MedicineRequest ||
  mongoose.model("MedicineRequest", medicineRequestSchema);

export default MedicineRequest;
