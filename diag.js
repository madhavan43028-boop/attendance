require('dotenv').config();
const mongoose = require('mongoose');
const A = require('./models/Attendance');
mongoose.connect(process.env.MONGO_URI).then(async () => {
  const all = await A.find().sort({date:1, workerType:1});
  console.log('TOTAL:', all.length);
  all.forEach(a => {
    const w = (a.fullDay*a.perDayWage)+(a.halfDay*a.perDayWage/2)+(a.otHours*a.otRate);
    process.stdout.write(a.date+'|'+a.workerType+'|full='+a.fullDay+'|half='+a.halfDay+'|rate='+a.perDayWage+'|proj='+a.projectId+'|wage='+w+'\n');
  });
  mongoose.disconnect();
}).catch(e => { console.error(e.message); process.exit(1); });
