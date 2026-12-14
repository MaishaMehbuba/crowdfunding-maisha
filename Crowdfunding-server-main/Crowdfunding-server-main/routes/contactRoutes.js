import express from "express";
import { query } from "../config/db.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { name, email, message } = req.body;
    if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || "") || !message || message.trim().length < 10) {
      return res.status(400).json({
        message: "Please provide a valid name, email, and a message of at least 10 characters.",
      });
    }

    const result = await query(
      "INSERT INTO contacts (name, email, message, submitted_at) VALUES (?, ?, ?, NOW())",
      [name.trim(), email.trim().toLowerCase(), message.trim()]
    );
    res.status(201).json({ message: "Message received", id: result.insertId });
  } catch (err) {
    res.status(500).json({ message: "Failed to save contact message", error: err.message });
  }
});

export default router;
