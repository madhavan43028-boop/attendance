require('dotenv').config();
const mongoose = require('mongoose');
const Attendance = require('./models/Attendance');

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const all = await Attendance.find().sort({ date: 1, workerType: 1 });
  console.log(`\n=== ALL ATTENDANCE RECORDS (${all.length} total) ===`);
  
  all.forEach(a => {
    const wage = (a.fullDay * a.perDayWage) + (a.halfDay * a.perDayWage / 2) + (a.otHours * a.otRate);
    console.log(`  ${a.date} | ${a.workerType.padEnd(12)} | full=${a.fullDay} half=${a.halfDay} ot=${a.otHours} | rate=₹${a.perDayWage} | computed=₹${wage} | stored=₹${a.totalAmount} | project=${a.projectId}`);
  });

  // Show week breakdown
  const weekStart = '2026-03-30';
  const weekEnd   = '2026-04-05';
  const weekData  = all.filter(a => a.date >= weekStart && a.date <= weekEnd);
  let weekTotal = 0;
  console.log(`\n=== WEEK ${weekStart} → ${weekEnd} (${weekData.length} records) ===`);
  weekData.forEach(a => {
    const wage = (a.fullDay * a.perDayWage) + (a.halfDay * a.perDayWage / 2) + (a.otHours * a.otRate);
    weekTotal += wage;
    console.log(`   ${a.date} | ${a.workerType.padEnd(12)} | full=${a.fullDay} half=${a.halfDay} | rate=₹${a.perDayWage} | ₹${wage}`);
  });
  console.log(`\n   ✅ Week Gross Total = ₹${weekTotal}`);
  console.log(`   (Dashboard weekGross() & Report should BOTH show this)\n`);

  mongoose.disconnect();
}).catch(err => { console.error(err); process.exit(1); });
