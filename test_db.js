require('dotenv').config();
const mongoose = require('mongoose');

let uri = process.env.MONGO_URI;
if (uri) {
    // Manually strip any carriage returns or newlines
    uri = uri.replace(/[\r\n]/g, '').trim();
}

console.log('--- DB Connection Test ---');
console.log('Cleaned URI length:', uri ? uri.length : 0);
console.log('Cleaned password part:', uri ? uri.split('://')[1].split('@')[0].split(':')[1] : 'N/A');

if (!uri) {
    console.error('MONGO_URI is undefined!');
    process.exit(1);
}

mongoose.connect(uri)
  .then(() => {
    console.log('Connected successfully!');
    process.exit(0);
  })
  .catch(err => {
    console.error('Connection failed:', err.message);
    process.exit(1);
  });
