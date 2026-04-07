const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  workerType: { type: String, required: true },
  workerLabel: { type: String, default: '' },
  projectId: { type: String, required: true, default: 'default-project' },
  date: { type: String, required: true },
  fullDay: { type: Number, default: 0 },
  halfDay: { type: Number, default: 0 },
  otHours: { type: Number, default: 0 },
  perDayWage: { type: Number, default: 0 },
  otRate: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  proofImage: { type: String, default: null },
  description: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

// Unique index for workerType, date, and projectId
attendanceSchema.index({ workerType: 1, date: 1, projectId: 1 }, { unique: true });

// Auto calculation middleware
attendanceSchema.pre("save", function () {
  this.totalAmount =
    this.fullDay * this.perDayWage +
    (this.halfDay * this.perDayWage) / 2 +
    this.otHours * this.otRate;
});

module.exports = mongoose.model("Attendance", attendanceSchema);
