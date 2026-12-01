
import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
  {
    pharmacy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pharmacy",
      required: true,
      index: true,
    },

    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medicine",
      required: true,
      index: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    stockQuantity: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Stock quantity must be a whole number",
      },
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate inventory records for the same
// medicine at the same pharmacy.
inventorySchema.index(
  { pharmacy: 1, medicine: 1 },
  { unique: true }
);

inventorySchema.pre("save", function () {
  this.isAvailable = this.stockQuantity > 0;
  this.lastUpdated = new Date();
});

const Inventory = mongoose.model("Inventory", inventorySchema);

export default Inventory;
