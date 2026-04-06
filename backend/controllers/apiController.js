const Attendance = require('../models/Attendance');
const Advance = require('../models/Advance');
const Wage = require('../models/Wage');

// ══════════════════════════════
// INITIAL LOAD — Fetch all data
// ══════════════════════════════
exports.getAllData = async (req, res) => {
  try {
    // Fetch all attendance records, grouped by date + workerType
    const attendances = await Attendance.find().sort({ date: -1 });
    let attendanceObj = {};
    attendances.forEach(a => {
      if (!attendanceObj[a.date]) attendanceObj[a.date] = {};
      attendanceObj[a.date][a.workerType] = {
        _id: a._id,
        p: a.fullDay,
        h: a.halfDay,
        ot: a.otHours,
        perDayWage: a.perDayWage,
        otRate: a.otRate,
        totalAmount: a.totalAmount,
        saved: true
      };
    });

    const advances = await Advance.find().sort({ date: -1 });

    let wageDoc = await Wage.findOne({ type: 'wages' });
    if (!wageDoc) {
      wageDoc = new Wage({ type: 'wages' });
      await wageDoc.save();
    }

    res.json({
      attendance: attendanceObj,
      allAttendances: attendances, // Add the raw attendance array for chart functionality
      advances: advances,
      wages: wageDoc.rates
    });
  } catch (error) {
    console.error('getAllData error:', error);
    res.status(500).json({ error: 'Server error fetching data' });
  }
};

// ══════════════════════════════
// ATTENDANCE — Full CRUD
// ══════════════════════════════

// GET /api/attendance?date=YYYY-MM-DD
exports.getAttendance = async (req, res) => {
  try {
    const { date, workerType } = req.query;
    let query = {};
    if (date) query.date = date;
    if (workerType) query.workerType = workerType;

    const records = await Attendance.find(query).sort({ workerType: 1 });
    res.json(records);
  } catch (error) {
    console.error('getAttendance error:', error);
    res.status(500).json({ error: 'Server error fetching attendance' });
  }
};

// POST /api/attendance — Create or Upsert attendance for a worker type on a date
exports.saveAttendance = async (req, res) => {
  try {
    const { workerType, workerLabel, date, fullDay, halfDay, otHours, perDayWage, otRate, description } = req.body;

    // Validation
    if (!workerType || !date) {
      return res.status(400).json({ error: 'workerType and date are required' });
    }
    if (perDayWage === undefined || perDayWage <= 0) {
      return res.status(400).json({ error: 'perDayWage is required and must be greater than 0' });
    }
    if (fullDay < 0 || halfDay < 0 || otHours < 0) {
      return res.status(400).json({ error: 'Values cannot be negative' });
    }

    const fd = fullDay || 0;
    const hd = halfDay || 0;
    const ot = otHours || 0;
    const w = perDayWage || 0;
    const otr = otRate || 75;
    const totalAmount = (fd * w) + (hd * (w / 2)) + (ot * otr);

    // Upsert: if record exists for this workerType+date, update it. Otherwise create.
    const record = await Attendance.findOneAndUpdate(
      { workerType, date },
      {
        workerLabel: workerLabel || workerType,
        fullDay: fd,
        halfDay: hd,
        otHours: ot,
        perDayWage: w,
        otRate: otr,
        totalAmount,
        description: description || '',
        updatedAt: new Date()
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json({ message: 'Attendance saved successfully', data: record });
  } catch (error) {
    console.error('saveAttendance error:', error);
    res.status(500).json({ error: 'Server error saving attendance' });
  }
};

// PUT /api/attendance/:id — Update existing attendance record by _id
exports.updateAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullDay, halfDay, otHours, perDayWage, otRate } = req.body;

    // Validation
    if (fullDay !== undefined && fullDay < 0) return res.status(400).json({ error: 'fullDay cannot be negative' });
    if (halfDay !== undefined && halfDay < 0) return res.status(400).json({ error: 'halfDay cannot be negative' });
    if (otHours !== undefined && otHours < 0) return res.status(400).json({ error: 'otHours cannot be negative' });

    const existing = await Attendance.findById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Attendance record not found' });
    }

    const fd = fullDay !== undefined ? fullDay : existing.fullDay;
    const hd = halfDay !== undefined ? halfDay : existing.halfDay;
    const ot = otHours !== undefined ? otHours : existing.otHours;
    const w = perDayWage !== undefined ? perDayWage : existing.perDayWage;
    const otr = otRate !== undefined ? otRate : existing.otRate;
    const totalAmount = (fd * w) + (hd * (w / 2)) + (ot * otr);

    const updated = await Attendance.findByIdAndUpdate(
      id,
      { fullDay: fd, halfDay: hd, otHours: ot, perDayWage: w, otRate: otr, totalAmount, updatedAt: new Date() },
      { new: true }
    );

    res.json({ message: 'Attendance updated successfully', data: updated });
  } catch (error) {
    console.error('updateAttendance error:', error);
    res.status(500).json({ error: 'Server error updating attendance' });
  }
};

// DELETE /api/attendance/:id — Delete attendance record by _id
exports.deleteAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Attendance.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ error: 'Attendance record not found' });
    }

    res.json({ message: 'Attendance deleted', data: deleted });
  } catch (error) {
    console.error('deleteAttendance error:', error);
    res.status(500).json({ error: 'Server error deleting attendance' });
  }
};

// ══════════════════════════════
// WAGES
// ══════════════════════════════
exports.updateWages = async (req, res) => {
  try {
    const { rates } = req.body;
    if (!rates) {
      return res.status(400).json({ error: 'Rates object is required' });
    }
    await Wage.findOneAndUpdate(
      { type: 'wages' },
      { rates },
      { new: true, upsert: true }
    );
    res.json({ message: 'Wages updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error updating wages' });
  }
};

// ══════════════════════════════
// ADVANCES — Full CRUD
// ══════════════════════════════

// GET /api/advances?worker=xxx&from=yyyy-mm-dd&to=yyyy-mm-dd&filter=week|month
exports.getAdvances = async (req, res) => {
  try {
    const { worker, from, to, filter } = req.query;
    let query = {};

    if (worker) {
      query.workerName = { $regex: worker, $options: 'i' };
    }

    if (from && to) {
      query.date = { $gte: from, $lte: to };
    } else if (filter === 'week') {
      const today = new Date();
      const day = today.getDay();
      const diff = day === 0 ? -6 : 1 - day;
      const mon = new Date(today);
      mon.setDate(today.getDate() + diff);
      const sat = new Date(mon);
      sat.setDate(mon.getDate() + 5);
      query.date = {
        $gte: mon.toISOString().split('T')[0],
        $lte: sat.toISOString().split('T')[0]
      };
    } else if (filter === 'month') {
      const today = new Date();
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      query.date = {
        $gte: firstDay.toISOString().split('T')[0],
        $lte: lastDay.toISOString().split('T')[0]
      };
    }

    const advances = await Advance.find(query).sort({ date: -1 });
    res.json(advances);
  } catch (error) {
    console.error('getAdvances error:', error);
    res.status(500).json({ error: 'Server error fetching advances' });
  }
};

// POST /api/advances
exports.addAdvance = async (req, res) => {
  try {
    const { trade, workerName, date, amount } = req.body;
    if (!trade || !workerName || !date || amount === undefined) {
      return res.status(400).json({ error: 'All fields are required: trade, workerName, date, amount' });
    }
    if (amount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }

    const newAdvance = new Advance({
      id: req.body.id || Date.now().toString(),
      trade,
      workerName,
      date,
      amount
    });
    await newAdvance.save();
    res.json({ message: 'Advance added successfully', data: newAdvance });
  } catch (error) {
    console.error('addAdvance error:', error);
    res.status(500).json({ error: 'Server error adding advance' });
  }
};

// PUT /api/advances/:id
exports.updateAdvance = async (req, res) => {
  try {
    const { id } = req.params;
    const { trade, workerName, date, amount } = req.body;

    if (amount !== undefined && amount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }

    const updated = await Advance.findOneAndUpdate(
      { id },
      { trade, workerName, date, amount },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Advance not found' });
    }

    res.json({ message: 'Advance updated successfully', data: updated });
  } catch (error) {
    console.error('updateAdvance error:', error);
    res.status(500).json({ error: 'Server error updating advance' });
  }
};

// DELETE /api/advances/:id
exports.deleteAdvance = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Advance.findOneAndDelete({ id });

    if (!deleted) {
      return res.status(404).json({ error: 'Advance not found' });
    }

    res.json({ message: 'Advance deleted successfully' });
  } catch (error) {
    console.error('deleteAdvance error:', error);
    res.status(500).json({ error: 'Server error deleting advance' });
  }
};
