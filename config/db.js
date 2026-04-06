const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    console.log("Attempting to connect to MongoDB...");
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected successfully: ${conn.connection.host}`);
  } catch (error) {
    console.log("❌ MongoDB Connection Error Details:");
    console.log("Message:", error.message);
    console.log("Stack:", error.stack);
    process.exit(1);
  }
};

module.exports = connectDB;
