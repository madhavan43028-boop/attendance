const Advance = require("../models/Advance");

// @desc Create new advance
// @route POST /api/advances
exports.createAdvance = async (req, res) => {
  try {
    const { trade, workerName, date, amount } = req.body;
    
    const advance = new Advance({
      id: req.body.id || Date.now().toString(), // Legacy ID for frontend compatibility
      trade,
      workerName,
      date, // String YYYY-MM-DD
      amount
    });

    const savedAdvance = await advance.save();
    res.status(201).json({ message: 'Advance added successfully', data: savedAdvance });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// @desc Get advances (all or by date)
// @route GET /api/advances
exports.getAdvances = async (req, res) => {
  try {
    const { date } = req.query;
    let query = {};
    if (date) query.date = date; // String comparison
    
    const advances = await Advance.find(query).sort({ date: -1 });
    res.json(advances);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// @desc Update advance
// @route PUT /api/advances/:id
exports.updateAdvance = async (req, res) => {
  try {
    const { trade, workerName, date, amount } = req.body;
    // Support finding by both legacy id (string) or mongo _id
    let advance = await Advance.findOne({ id: req.params.id });
    if (!advance && req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      advance = await Advance.findById(req.params.id);
    }
    if (!advance) return res.status(404).json({ message: "Advance not found" });

    advance.trade = trade || advance.trade;
    advance.workerName = workerName || advance.workerName;
    advance.date = date || advance.date;
    advance.amount = amount !== undefined ? amount : advance.amount;
    
    await advance.save();
    res.json({ message: 'Advance updated successfully', data: advance });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// @desc Delete advance
// @route DELETE /api/advances/:id
exports.deleteAdvance = async (req, res) => {
  try {
    // First try finding by legacy string id
    let deleted = await Advance.findOneAndDelete({ id: req.params.id });
    
    // If not found, try by MongoDB _id (only if it looks like a valid ObjectId)
    if (!deleted && req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      deleted = await Advance.findByIdAndDelete(req.params.id);
    }
    
    if (!deleted) return res.status(404).json({ message: "Advance not found" });
    res.json({ message: "Advance removed successfully", data: deleted });
  } catch (error) {
    console.error('Delete advance error:', error);
    res.status(400).json({ error: error.message });
  }
};
