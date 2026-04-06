const mongoose = require("mongoose");

const advanceSchema = new mongoose.Schema({
  // Adding id for compatibility with the frontend's legacy state (it uses a string ID)
  id: { type: String, required: true, unique: true },
  trade: { type: String, required: true },
  workerName: { type: String, required: true },
  date: { type: String, required: true }, // Using String (YYYY-MM-DD)
  amount: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Advance", advanceSchema);
