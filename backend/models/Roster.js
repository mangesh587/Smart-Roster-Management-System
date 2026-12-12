import mongoose from "mongoose";

const rosterEntrySchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true
    },
    status: {
      type: String,
      enum: [
        "WORKING",
        "WEEKLY_OFF",
        "LEAVE",
        "COMP_OFF",
        "PUBLIC_HOLIDAY"
      ],
      required: true
    },
    holidayName: {
      type: String,
      default: ""
    },
    assignments: [
      {
        brand: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Brand"
        },
        brandName: String,
        processName: String
      }
    ]
  },
  { _id: false }
);


const conflictSchema = mongoose.Schema(
  {
    date: String,
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand"
    },
    brandName: String,
    processName: String,
    required: Number,
    available: Number,
    message: String,
    severity: { type: String, default: "HIGH" }
  },
  { _id: false }
);


// Stores assignments manually made while resolving coverage issues.
const manualAssignmentSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true
    },
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
      required: true
    },
    brandName: String,
    processName: {
      type: String,
      required: true
    }
  },
  { _id: false }
);

const rosterSchema = new mongoose.Schema(
  {
    month: {
      type: Number,
      required: true
    },
    year: {
      type: Number,
      required: true
    },
    entries: [rosterEntrySchema],
    conflicts: [conflictSchema],

    manualAssignments: {
      type: [manualAssignmentSchema],
      default: []
    },

    generatedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

rosterSchema.index(
  { month: 1, year: 1 },
  { unique: true }
);

export default mongoose.model("Roster", rosterSchema);