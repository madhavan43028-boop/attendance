const express = require('express');
const router = express.Router();
const apiController = require('../controllers/apiController');

// ── Core data (initial load) ──
router.get('/data', apiController.getAllData);

// ── Attendance CRUD ──
router.get('/attendance', apiController.getAttendance);
router.post('/attendance', apiController.saveAttendance);
router.put('/attendance/:id', apiController.updateAttendance);
router.delete('/attendance/:id', apiController.deleteAttendance);

// ── Wages ──
router.post('/wages', apiController.updateWages);

// ── Advances CRUD ──
router.get('/advances', apiController.getAdvances);
router.post('/advances', apiController.addAdvance);
router.put('/advances/:id', apiController.updateAdvance);
router.delete('/advances/:id', apiController.deleteAdvance);

module.exports = router;
