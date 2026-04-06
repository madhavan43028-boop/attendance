require("dotenv").config();
const mongoose = require("mongoose");
const Attendance = require("./models/Attendance");

const fixIndexes = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB...");

    // List current indexes
    const indexes = await Attendance.collection.listIndexes().toArray();
    console.log("Current indexes:", JSON.stringify(indexes, null, 2));

    // Identify the conflicting index (workerType_1_date_1)
    const oldIndexName = "workerType_1_date_1";
    if (indexes.some(idx => idx.name === oldIndexName)) {
      console.log(`Dropping old index: ${oldIndexName}`);
      await Attendance.collection.dropIndex(oldIndexName);
      console.log("Old index dropped.");
    } else {
      console.log("Old index not found, skipping drop.");
    }

    // New index logic is in models/Attendance.js
    // We can also manually ensure it here for immediate effect
    console.log("Creating new index { workerType: 1, date: 1, projectId: 1 }...");
    await Attendance.collection.createIndex({ workerType: 1, date: 1, projectId: 1 }, { unique: true });
    console.log("New index created successfully.");

    process.exit(0);
  } catch (err) {
    console.error("Error fixing indexes:", err);
    process.exit(1);
  }
};

fixIndexes();
