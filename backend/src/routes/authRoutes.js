
import express from "express";

import {
  register,
  login,
  getProfile,
  updateProfile
} from "../controllers/authController.js";

import protect from "../middleware/authmiddleware.js";

const router = express.Router();

// Registration
router.post("/register", register);

// Login
router.post("/login", login);

// Patient profile
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);

export default router;
