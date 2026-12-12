
import express from "express";
import Holiday from "../models/Holiday.js";

const router = express.Router();

// VALIDATE DATE WITHOUT TIMEZONE CONVERSION
const isValidDate = (value) => {
  if (typeof value !== "string") return false;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1) return false;

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

// GET ALL HOLIDAYS
router.get("/", async (req, res, next) => {
  try {
    const holidays = await Holiday.find().sort({ date: 1 });
    res.json(holidays);
  } catch (err) {
    next(err);
  }
});

// ADD HOLIDAY
router.post("/", async (req, res, next) => {
  try {
    const { name, date, description = "" } = req.body;

    if (typeof name !== "string" || !name.trim() || !date) {
      return res.status(400).json({
        message: "Holiday name and date are required."
      });
    }

    if (!isValidDate(date)) {
      return res.status(400).json({
        message: "Enter a valid date in YYYY-MM-DD format."
      });
    }

    const holiday = await Holiday.create({
      name: name.trim(),
      date,
      description
    });

    res.status(201).json({
      message: "Holiday added successfully.",
      holiday
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: "A holiday already exists on this date."
      });
    }

    next(err);
  }
});

// UPDATE HOLIDAY
router.put("/:id", async (req, res, next) => {
  try {
    const { name, date, description = "" } = req.body;

    if (typeof name !== "string" || !name.trim() || !date) {
      return res.status(400).json({
        message: "Holiday name and date are required."
      });
    }

    if (!isValidDate(date)) {
      return res.status(400).json({
        message: "Enter a valid date in YYYY-MM-DD format."
      });
    }

    const holiday = await Holiday.findByIdAndUpdate(
      req.params.id,
      {
        name: name.trim(),
        date,
        description
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!holiday) {
      return res.status(404).json({
        message: "Holiday not found."
      });
    }

    res.json({
      message: "Holiday updated successfully.",
      holiday
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: "A holiday already exists on this date."
      });
    }

    next(err);
  }
});

// DELETE HOLIDAY
router.delete("/:id", async (req, res, next) => {
  try {
    const holiday = await Holiday.findByIdAndDelete(req.params.id);

    if (!holiday) {
      return res.status(404).json({
        message: "Holiday not found."
      });
    }

    res.json({
      message: "Holiday deleted successfully."
    });
  } catch (err) {
    next(err);
  }
});

export default router;
