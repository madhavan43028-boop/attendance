const mongoose = require('mongoose');

const advanceSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  trade: { type: String, required: true },
  workerName: { type: String, required: true },
  date: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  createdAt: { type: Date, default: Date.now }
});

// Index for fast queries
advanceSchema.index({ date: 1 });
advanceSchema.index({ workerName: 1 });

module.exports = mongoose.model('Advance', advanceSchema);
