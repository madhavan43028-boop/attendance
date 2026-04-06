const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, required: true }, // Residential / Commercial
  area: { type: Number, required: true },
  startDate: { type: Date, required: true },
  costs: {
    civil: { type: Number, default: 0 },
    electrical: { type: Number, default: 0 },
    plumbing: { type: Number, default: 0 },
    painting: { type: Number, default: 0 }
  },
  total: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Project', ProjectSchema);
