import express from "express";
import { query } from "../config/db.js";
import { getSerializedUserByEmail } from "../utils/dbHelpers.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

router.get("/me", verifyToken, async (req, res) => {
  try {
    const user = await getSerializedUserByEmail(req.decoded.email);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Could not load user profile", error: err.message });
  }
});

// Update own profile (name + photo only — email/role/credits are not self-editable)
router.patch("/me", verifyToken, async (req, res) => {
  try {
    const { name, photoURL } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: "Name is required" });

    await query(
      "UPDATE users SET name = ?, photo_url = ? WHERE email = ?",
      [name.trim(), photoURL || "", req.decoded.email]
    );
    const user = await getSerializedUserByEmail(req.decoded.email);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Could not update profile", error: err.message });
  }
});

export default router;
