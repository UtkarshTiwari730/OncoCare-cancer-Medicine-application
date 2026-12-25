import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import User from "./models/user.js";

dotenv.config();

const createAdmin = async () => {
  try {
    const {
      MONGO_URI,
      ADMIN_EMAIL: email,
      ADMIN_PASSWORD: password,
    } = process.env;

    if (!MONGO_URI || !email || !password) {
      console.error("Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD first.");
      process.exitCode = 1;
      return;
    }

    await mongoose.connect(MONGO_URI);

    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      console.log("Admin account already exists.");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: "OncoCare Admin",
      email,
      password: hashedPassword,
      role: "admin",
    });

    console.log("Admin account created successfully.");
    console.log("Email:", email);
  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();