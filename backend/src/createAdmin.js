import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import User from "./models/user.js";

dotenv.config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI="mongodb+srv://utkarsht276_db_user:Goodboy@cluster0.m2nnpqr.mongodb.net/cancer_medicine?retryWrites=true&w=majority");
        
    // JWT_SECRET=oncoCare_dev_secret_2026_change_this_to_a_long_random_value
   

    const email = "rajju69@gmail.com";
    const password = "rajjubeta69";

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
    console.log("Password:", password);
  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();