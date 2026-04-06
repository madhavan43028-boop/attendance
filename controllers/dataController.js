const Attendance = require("../models/Attendance");
const Advance = require("../models/Advance");
const Wage = require("../models/Wage");

// @desc Fetch all data for initial frontend load
// @route GET /api/data
exports.getAllData = async (req, res) => {
  try {
    // 1. Fetch all attendance and transform to the nested format the frontend expects
    const attendances = await Attendance.find().sort({ date: -1 });
    let attendanceObj = {};
    attendances.forEach(a => {
      if (!attendanceObj[a.date]) attendanceObj[a.date] = {};
      // Only keep the first (most-recently-saved) record per workerType per date
      if (!attendanceObj[a.date][a.workerType]) {
        attendanceObj[a.date][a.workerType] = {
          _id: a._id,
          p: a.fullDay,
          h: a.halfDay,
          ot: a.otHours,
          perDayWage: a.perDayWage,
          otRate: a.otRate,
          totalAmount: a.totalAmount,
          proofImage: a.proofImage || null,
          description: a.description || "",
          saved: true
        };
      }
    });

    // 2. Fetch all advances
    const advances = await Advance.find().sort({ date: -1 });

    // 3. Fetch default wages
    let wageDoc = await Wage.findOne({ type: 'wages' });
    if (!wageDoc) {
      wageDoc = new Wage({ type: 'wages' });
      await wageDoc.save();
    }

    res.json({
      attendance: attendanceObj,
      allAttendances: attendances,
      advances: advances,
      wages: wageDoc.rates
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc Update global wages
// @route POST /api/wages
exports.updateWages = async (req, res) => {
  try {
    const { rates } = req.body;
    await Wage.findOneAndUpdate(
      { type: 'wages' },
      { rates },
      { new: true, upsert: true }
    );
    res.json({ message: 'Wages updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
