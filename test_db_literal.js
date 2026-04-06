const mongoose = require('mongoose');

// Latest credentials: pandiyanpmc001_db_user / pandiyan123
const uri = "mongodb+srv://pandiyanpmc001_db_user:pandiyan123@cluster0.unz6kvd.mongodb.net/buildmyhome?retryWrites=true&w=majority&appName=Cluster0";

console.log('--- DB Connection Test ---');

mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 }) // Faster timeout
  .then(() => {
    console.log('✅ Connected successfully!');
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Connection failed:', err.message);
    process.exit(1);
  });
