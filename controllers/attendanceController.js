const Attendance = require("../models/Attendance");

// @desc Create new attendance
// @route POST /api/attendance
exports.createAttendance = async (req, res) => {
  try {
    console.log('Create attendance request:', req.body);
    
    const { workerType, workerLabel, date, fullDay, halfDay, otHours, perDayWage, otRate, proofImage, description, projectId } = req.body;

    // Validation
    if (!workerType || !date) {
      return res.status(400).json({ 
        success: false, 
        message: "workerType and date are required" 
      });
    }

    // Logic: If all values are 0 or empty, we don't need a record.
    if (!fullDay && !halfDay && !otHours && !description && !proofImage) {
      return res.status(200).json({ 
        success: true,
        message: "No attendance or data to record.",
        data: null
      });
    }

    // Use default project if none provided
    const finalProjectId = projectId || 'default-project';
    const fw = perDayWage || 0;
    const fd = fullDay || 0;
    const hd = halfDay || 0;
    const oth = otHours || 0;
    const otr = otRate || 0;
    // Explicitly calculate totalAmount (pre-save hook is bypassed by findByIdAndUpdate)
    const computedTotal = fd * fw + (hd * fw / 2) + (oth * otr);

    // Check if record already exists for this workerType + date on this project
    const existingRecord = await Attendance.findOne({ 
      workerType, 
      date,
      projectId: finalProjectId
    });

    let attendance;
    if (existingRecord) {
      // Update existing record
      attendance = await Attendance.findByIdAndUpdate(
        existingRecord._id,
        { 
          workerLabel: workerLabel || workerType,
          fullDay: fd, 
          halfDay: hd, 
          otHours: oth,
          perDayWage: fw, 
          otRate: otr,
          totalAmount: computedTotal,
          projectId: finalProjectId,
          proofImage: proofImage !== undefined ? proofImage : (existingRecord.proofImage || null),
          description: description !== undefined ? description : (existingRecord.description || ''),
          updatedAt: new Date()
        },
        { new: true, runValidators: true }
      );
    } else {
      // Create new record
      attendance = new Attendance({
        workerType,
        workerLabel: workerLabel || workerType,
        date,
        fullDay: fd,
        halfDay: hd,
        otHours: oth,
        perDayWage: fw,
        otRate: otr,
        totalAmount: computedTotal,
        projectId: finalProjectId,
        proofImage: proofImage || null,
        description: description || ''
      });
      await attendance.save();
    }

    console.log('Attendance saved successfully:', attendance);

    res.status(200).json({ 
      success: true,
      message: 'Attendance saved successfully', 
      data: attendance 
    });
  } catch (error) {
    console.error('Error saving attendance:', error);
    res.status(400).json({ 
      success: false,
      error: error.message 
    });
  }
};

// @desc Get attendance by date
// @route GET /api/attendance?date=YYYY-MM-DD
exports.getAttendanceByDate = async (req, res) => {
  try {
    const { date, projectId } = req.query;
    if (!date) return res.status(400).json({ 
      success: false,
      message: "Date is required" 
    });

    const query = { date };
    if (projectId) query.projectId = projectId;

    const records = await Attendance.find(query).sort({ workerType: 1 });
    
    res.status(200).json({ 
      success: true,
      data: records 
    });
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(400).json({ 
      success: false,
      error: error.message 
    });
  }
};

// @desc Update attendance
// @route PUT /api/attendance/:id
exports.updateAttendance = async (req, res) => {
  try {
    console.log('Update request received for ID:', req.params.id);
    console.log('Request body:', req.body);
    
    const { fullDay, halfDay, otHours } = req.body;

    // Logic: If all values = 0 → delete record
    if (fullDay === 0 && halfDay === 0 && otHours === 0) {
      console.log('All values are zero, deleting record');
      await Attendance.findByIdAndDelete(req.params.id);
      return res.status(200).json({ 
        success: true,
        message: "Attendance record deleted as all values are zero." 
      });
    }

    console.log('Updating attendance record...');
    const attendance = await Attendance.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!attendance) {
      console.log('Attendance record not found');
      return res.status(404).json({ 
        success: false,
        message: "Attendance record not found" 
      });
    }

    console.log('Attendance updated successfully:', attendance);

    res.status(200).json({ 
      success: true,
      message: 'Attendance updated successfully', 
      data: attendance 
    });
  } catch (error) {
    console.error('Error updating attendance:', error);
    res.status(400).json({ 
      success: false,
      error: error.message 
    });
  }
};

// @desc Delete attendance
// @route DELETE /api/attendance/:id
exports.deleteAttendance = async (req, res) => {
  try {
    const deleted = await Attendance.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ 
      success: false,
      message: "Attendance record not found" 
    });
    
    res.status(200).json({ 
      success: true,
      message: "Attendance record removed", 
      data: deleted 
    });
  } catch (error) {
    console.error('Error deleting attendance:', error);
    res.status(400).json({ 
      success: false,
      error: error.message 
    });
  }
};
