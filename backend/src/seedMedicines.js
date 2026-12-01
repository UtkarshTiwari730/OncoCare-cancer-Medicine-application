
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import mongoose from "mongoose";
import Medicine from "./models/medicine.js";

dotenv.config();

const sampleMedicines = [
  {
    name: "Paracetamol",
    genericName: "Paracetamol",
    brandName: "Generic",
    strength: "500 mg",
    dosageForm: "Tablet",
    category: "Pain relief",
    prescriptionRequired: false,
  },
  {
    name: "Amoxicillin",
    genericName: "Amoxicillin",
    brandName: "Generic",
    strength: "500 mg",
    dosageForm: "Capsule",
    category: "Antibiotic",
    prescriptionRequired: true,
  },
  {
    name: "Ondansetron",
    genericName: "Ondansetron",
    brandName: "Generic",
    strength: "4 mg",
    dosageForm: "Tablet",
    category: "Antiemetic",
    prescriptionRequired: true,
  },
  {
    name: "Filgrastim",
    genericName: "Filgrastim",
    brandName: "Generic",
    strength: "300 mcg",
    dosageForm: "Injection",
    category: "Supportive care",
    prescriptionRequired: true,
  },
{
    name: "Letrozole",
    genericName: "Letrozole",
    brandName: "Generic",
    strength: "2.5 mg",
    dosageForm: "Tablet",
    category: "Other",
    prescriptionRequired: true,
},
    
  {
    name: "Life Cycle products",
    brandName: "Life Cycle products",
    strength: "Not specified",
    dosageForm: "Not specified",
    category: "Other",
    prescriptionRequired: true,
  },
  {
    name: "Lactoferin 500",
    brandName: "Lactoferin 500",
    strength: "500 (unit to confirm)",
    dosageForm: "Not specified",
    category: "Other",
    prescriptionRequired: true,
  },
  {
    name: "Gemical D",
    brandName: "Gemical D",
    strength: "Not specified",
    dosageForm: "Not specified",
    category: "Other",
    prescriptionRequired: true,
  },
  {
    name: "B-Long",
    brandName: "B-Long",
    strength: "Not specified",
    dosageForm: "Not specified",
    category: "Other",
    prescriptionRequired: true,
  },
  {
    name: "Polycain",
    brandName: "Polycain",
    strength: "Not specified",
    dosageForm: "Not specified",
    category: "Other",
    prescriptionRequired: true,
  },
  {
    name: "Carboplatin Injection",
    genericName: "Carboplatin",
    strength: "Not specified",
    dosageForm: "Injection",
    category: "Chemotherapy",
    prescriptionRequired: true,
  },
  {
    name: "Paclitex",
    brandName: "Paclitex",
    strength: "Not specified",
    dosageForm: "Not specified",
    category: "Other",
    prescriptionRequired: true,
  },

  
];

async function seedMedicines() {
  try {
    await connectDB();

    for (const medicine of sampleMedicines) {
      await Medicine.updateOne(
        { name: medicine.name, strength: medicine.strength },
        { $setOnInsert: medicine },
        { upsert: true }
      );
    }

    console.log("Sample medicine records added or already exist.");
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedMedicines();
