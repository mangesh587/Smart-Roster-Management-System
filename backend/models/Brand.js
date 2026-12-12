
import mongoose from "mongoose";

const processSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    operatesOn: {
      type: [Number],
      default: [0, 1, 2, 3, 4, 5, 6]
    },
    holidaysOff: {
      type: Boolean,
      default: false
    },
    minStaff: {
      type: Number,
      default: 1
    }
  },
  { _id: false }
);

const brandSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    pod: {
      type: String,
      default: "General"
    },
    processes: {
      type: [processSchema],
      default: []
    },
    active: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

const Brand =
  mongoose.models.Brand ||
  mongoose.model("Brand", brandSchema);

export default Brand;
