import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
    registerUser,
    loginUser,  getMyProfile,  updateMyProfile
} from "../controllers/authController.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/profile", authMiddleware, getMyProfile);
router.patch("/profile", authMiddleware, updateMyProfile);

export default router;