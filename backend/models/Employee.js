import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema({
  brand: { type: mongoose.Schema.Types.ObjectId, ref: "Brand", required: true },
  processes: [{ type: String }]
}, { _id: false });

const leaveSchema = new mongoose.Schema({
  date: { type: String, required: true }, // YYYY-MM-DD
  type: { type: String, enum: ["LEAVE", "COMP_OFF"], default: "LEAVE" },
  status: { type: String, enum: ["PENDING", "APPROVED", "REJECTED"], default: "PENDING" }
}, { _id: false });

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  pod: { type: String, default: "Unassigned" },
  role: { type: String, default: "Employee" },
  weeklyOffs: { type: [Number], default: [0] }, // 0 Sunday ... 6 Saturday
  assignments: { type: [assignmentSchema], default: [] },
  leaves: { type: [leaveSchema], default: [] },
  active: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model("Employee", employeeSchema);
