
import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Medicine name is required"],
      trim: true,
      maxlength: 150,
      index: true,
    },

    genericName: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },

    brandName: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },

    activeIngredient: {
      type: String,
      trim: true,
      default: "",
    },

    strength: {
      type: String,
      trim: true,
      default: "",
    },

    dosageForm: {
      type: String,
      trim: true,
      default: "",
      // Examples: tablet, capsule, injection, syrup
    },

    manufacturer: {
      type: String,
      trim: true,
      default: "",
    },

    category: {
      type: String,
      trim: true,
      default: "Other",
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },

    prescriptionRequired: {
      type: Boolean,
      default: true,
    },

    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

medicineSchema.index({
  name: "text",
  genericName: "text",
  brandName: "text",
  activeIngredient: "text",
});

const Medicine = mongoose.model("Medicine", medicineSchema);

export default Medicine;
