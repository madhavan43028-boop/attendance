const express = require("express");
const router = express.Router();
const { getAllData, updateWages } = require("../controllers/dataController");

// Bulk data for initial load
router.get("/data", getAllData);

// Global wages
router.post("/wages", updateWages);

module.exports = router;
