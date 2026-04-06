const localDB = require('../local-db');

const connectDB = async () => {
  try {
    console.log("🗄️  Using local file-based database...");
    console.log("✅ Local database initialized successfully");
    
    // Initialize with sample data if empty
    const attendance = await localDB.findAttendance();
    const advances = await localDB.findAdvances();
    
    console.log(`📊 Found ${attendance.length} attendance records`);
    console.log(`💰 Found ${advances.length} advance records`);
    
    return true;
  } catch (error) {
    console.log("❌ Local database error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
