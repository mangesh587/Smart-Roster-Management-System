import express from "express";
import Brand from "../models/Brand.js";

const router = express.Router();

router.get("/", async (req, res, next) => {
  try { res.json(await Brand.find().sort({ name: 1 })); }
  catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  try {
    if (!req.body.name) return res.status(400).json({ message: "Brand name is required." });
    const brand = await Brand.create(req.body);
    res.status(201).json(brand);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "Brand already exists." });
    next(err);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const brand = await Brand.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!brand) return res.status(404).json({ message: "Brand not found." });
    res.json(brand);
  } catch (err) { next(err); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const brand = await Brand.findByIdAndDelete(req.params.id);
    if (!brand) return res.status(404).json({ message: "Brand not found." });
    res.json({ message: "Brand deleted." });
  } catch (err) { next(err); }
});

export default router;
