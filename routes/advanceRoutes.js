const express = require("express");
const router = express.Router();
const {
  createAdvance,
  getAdvances,
  updateAdvance,
  deleteAdvance
} = require("../controllers/advanceController");

router.post("/", createAdvance);
router.get("/", getAdvances);
router.put("/:id", updateAdvance);
router.delete("/:id", deleteAdvance);

module.exports = router;
