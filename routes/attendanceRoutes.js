const express = require("express");
const router = express.Router();
const {
  createAttendance,
  getAttendanceByDate,
  updateAttendance,
  deleteAttendance
} = require("../controllers/attendanceController");

router.post("/", createAttendance);
router.get("/", getAttendanceByDate);
router.put("/:id", updateAttendance);
router.delete("/:id", deleteAttendance);

module.exports = router;
