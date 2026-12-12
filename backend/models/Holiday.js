
import mongoose from "mongoose";

const holidaySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/
    },
    description: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

holidaySchema.index({ date: 1 }, { unique: true });

const Holiday =
  mongoose.models.Holiday ||
  mongoose.model("Holiday", holidaySchema);

export default Holiday;
