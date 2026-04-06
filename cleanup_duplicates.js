require('dotenv').config();
const mongoose = require('mongoose');
const A = require('./models/Attendance');

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const all = await A.find().sort({ date: 1, workerType: 1, createdAt: -1 });
  console.log('Total records before cleanup:', all.length);

  // Group by date+workerType, keep the most recent (first in sort order)
  const seen = {};
  const toDelete = [];

  all.forEach(a => {
    const key = `${a.date}|${a.workerType}`;
    if (!seen[key]) {
      seen[key] = a._id;
    } else {
      toDelete.push(a._id);
    }
  });

  console.log('Records to delete (duplicates):', toDelete.length);
  
  if (toDelete.length > 0) {
    const result = await A.deleteMany({ _id: { $in: toDelete } });
    console.log('Deleted:', result.deletedCount, 'duplicate records');
  }

  const remaining = await A.find().sort({ date: 1, workerType: 1 });
  console.log('\nRemaining records:', remaining.length);
  remaining.forEach(a => {
    const w = (a.fullDay * a.perDayWage) + (a.halfDay * a.perDayWage / 2) + (a.otHours * a.otRate);
    console.log(`  ${a.date} | ${a.workerType} | full=${a.fullDay} half=${a.halfDay} | rate=${a.perDayWage} | proj=${a.projectId} | wage=Rs.${w}`);
  });

  mongoose.disconnect();
  console.log('\nDone!');
}).catch(e => { console.error(e.message); process.exit(1); });
