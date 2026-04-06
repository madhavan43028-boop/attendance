require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const A = require('./models/Attendance');
mongoose.connect(process.env.MONGO_URI).then(async () => {
  const all = await A.find().sort({date:1, workerType:1});
  let out = 'TOTAL RECORDS: ' + all.length + '\n\n';
  all.forEach((a,i) => {
    out += `[${i}] date="${a.date}" | type="${a.workerType}" | full=${a.fullDay} half=${a.halfDay} | proj="${a.projectId}"\n`;
  });
  
  // Week summary
  out += '\n--- WEEK 2026-03-30 to 2026-04-05 ---\n';
  const week = all.filter(a => a.date >= '2026-03-30' && a.date <= '2026-04-05');
  let weekGross = 0;
  week.forEach(a => {
    const w = (a.fullDay * a.perDayWage) + (a.halfDay * a.perDayWage / 2) + (a.otHours * a.otRate);
    weekGross += w;
    out += `  ${a.date} | ${a.workerType} | full=${a.fullDay} | rate=${a.perDayWage} | wage=${w}\n`;
  });
  out += `  WEEK GROSS = ${weekGross}\n`;
  
  // All dates summary
  out += '\n--- UNIQUE DATES ---\n';
  const dates = [...new Set(all.map(a => a.date))].sort();
  dates.forEach(d => {
    const recs = all.filter(a => a.date === d);
    const total = recs.reduce((s,a) => s + (a.fullDay*a.perDayWage)+(a.halfDay*a.perDayWage/2)+(a.otHours*a.otRate), 0);
    out += `  ${d}: ${recs.length} records, total=Rs.${total}\n`;
    recs.forEach(a => { out += `    ${a.workerType}: full=${a.fullDay} half=${a.halfDay} rate=${a.perDayWage}\n`; });
  });
  
  fs.writeFileSync('diag_out.log', out);
  console.log('Written to diag_out.log');
  mongoose.disconnect();
}).catch(e => { console.error(e.message); process.exit(1); });
