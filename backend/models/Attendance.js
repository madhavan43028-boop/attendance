const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  workerType: { type: String, required: true },       // Trade ID e.g. 'mason', 'mhelper'
  workerLabel: { type: String },                      // Display label e.g. 'Mason'
  date: { type: String, required: true },             // YYYY-MM-DD
  fullDay: { type: Number, default: 0, min: 0 },
  halfDay: { type: Number, default: 0, min: 0 },
  otHours: { type: Number, default: 0, min: 0 },
  perDayWage: { type: Number, required: true, min: 0 },
  otRate: { type: Number, default: 75, min: 0 },
  totalAmount: { type: Number, default: 0, min: 0 },
  description: { type: String, default: '' },         // Work description/notes
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// One record per worker type per date
attendanceSchema.index({ workerType: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });

// Pre-save: recalculate totalAmount always
attendanceSchema.pre('save', function(next) {
  this.totalAmount = (this.fullDay * this.perDayWage)
                   + (this.halfDay * (this.perDayWage / 2))
                   + (this.otHours * this.otRate);
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('Attendance', attendanceSchema);
