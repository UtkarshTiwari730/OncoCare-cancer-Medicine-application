import mongoose from "mongoose";

const pharmacySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    pharmacyName: {
      type: String,
      required: true,
      trim: true
    },

    phone: {
      type: String,
      trim: true
    },

    address: {
      type: String,
      trim: true
    },

    city: {
      type: String,
      trim: true
    },

    verified: {
      type: Boolean,
      default: false
    }
  },

  {
    timestamps: true
  }
);

const Pharmacy =
  mongoose.models.Pharmacy ||
  mongoose.model("Pharmacy", pharmacySchema);


export default Pharmacy;