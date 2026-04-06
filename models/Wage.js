const mongoose = require("mongoose");

const wageSchema = new mongoose.Schema({
  type: { type: String, default: 'wages', unique: true },
  rates: {
    mason: { type: Number, default: 1100 },
    mhelper: { type: Number, default: 800 },
    fhelper: { type: Number, default: 600 },
    centring: { type: Number, default: 1000 },
    barbend: { type: Number, default: 1000 },
    painter: { type: Number, default: 1000 },
    elect: { type: Number, default: 1000 },
    tiles: { type: Number, default: 1000 },
    others: { type: Number, default: 800 }
  }
});

module.exports = mongoose.model('Wage', wageSchema);
