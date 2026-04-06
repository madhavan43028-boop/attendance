// ══════════════════════════════
// DATA & HELPERS
// ══════════════════════════════
const TRADES=[
  {id:'loganathan_mason', label:'Loganathan Mason', icon:'hammer', color:'#4f46e5'},
  {id:'vignesh_mason', label:'Vignesh Mason',     icon:'hammer', color:'#4f46e5'},
  {id:'ram_carpenter', label:'Ram Carpenter',     icon:'hammer', color:'#f59e0b'},
  {id:'govindhan_carpenter', label:'Govindhan Carpenters', icon:'hammer', color:'#ef4444'},
  {id:'mhelper', label:'Company Male Helper',   icon:'hard-hat', color:'#10b981'},
  {id:'loganathan_helper', label:'Loganathan Mason Helper', icon:'hard-hat', color:'#10b981'},
  {id:'vignesh_helper', label:'Vignesh Mason Helper', icon:'hard-hat', color:'#10b981'},
  {id:'fhelper', label:'Company Female Helper', icon:'user', color:'#e879f9'},
  {id:'painter', label:'Painters',      icon:'paint-bucket', color:'#f43f5e'},
  {id:'elect',   label:'Electricians',  icon:'zap', color:'#3b82f6'},
  {id:'tiles',   label:'Tiles',         icon:'layout-grid', color:'#0891b2'},
  {id:'others',  label:'Others',        icon:'more-horizontal', color:'#64748b'}
];
const DEF_WAGES={loganathan_mason:100, vignesh_mason:100, ram_carpenter:1000, govindhan_carpenter:1000, mhelper:800, loganathan_helper:800, vignesh_helper:800, fhelper:600,painter:1000,elect:1000,tiles:1000,others:800};
const OT_RATE=75;

let wages={...DEF_WAGES};
let attendance={};   // { "2026-03-27": { mason: {p,h,ot,...}, ... } }
let advances=[];
let projects=[];
let curDate=new Date();
let curProjectId='';
let curMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);
let dashWeekOffset=0; // 0=current, 1=next, -1=prev

const API_BASE = window.location.hostname === 'localhost' 
  ? `${window.location.protocol}//${window.location.hostname}:5000/api`
  : `${window.location.origin}/api`;

const fmt   =d=>d.toISOString().split('T')[0];
const parseD=s=>{const[y,m,d]=s.split('-');return new Date(y,m-1,d);};
const dayN  =d=>['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d.getDay()];
const isSun =d=>d.getDay()===0;
const isSat =d=>d.getDay()===6;
const inr   =n=>'₹'+Math.round(n).toLocaleString('en-IN');
const fmtS  =d=>d.toLocaleDateString('en-IN',{day:'numeric',month:'short'});

const drawIcons = () => { if(window.lucide) window.lucide.createIcons(); };

// ── Toast Notifications ──
function showToast(msg, type='success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  if(type === 'error') toast.style.borderLeftColor = '#ef4444';
  const iconName = type === 'error' ? 'alert-circle' : 'check-circle';
  toast.innerHTML = `<i data-lucide="${iconName}" style="width:20px; color:${type==='error'?'#ef4444':'var(--primary)'}"></i><span>${msg}</span>`;
  container.appendChild(toast);
  drawIcons();
  setTimeout(() => { 
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => { if(toast.parentNode) toast.remove(); }, 3000);
  }, 3000);
}

// ── API helpers ──
async function saveW(){
  try{
    await fetch(`${API_BASE}/wages`,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({rates:wages})
    });
  }catch(e){console.error(e);}
}

function ensure(ds){
  if(!attendance[ds])attendance[ds]={};
  TRADES.forEach(t=>{
    if(!attendance[ds][t.id])
      attendance[ds][t.id]={p:0,h:0,ot:0,saved:false,_id:null};
  });
}

// ── REMOVED OLD FUNCTIONS - USE ONLY calculateWeeklySummary() ──
// calcWage, calcTotal, cost functions REMOVED - use calculateWeeklySummary() only

// ── Helper function for individual day calculations (needed for some UI elements) ──
function calculateDayTotal(tradeId, dateStr) {
  const a = attendance[dateStr]?.[tradeId] || { p:0, h:0, ot:0 };
  const full = a.p || 0;
  const half = a.h || 0;
  const ot = a.ot || 0;
  const dayRate = a.perDayWage !== undefined ? a.perDayWage : wages[tradeId];
  const otRate = a.otRate !== undefined ? a.otRate : OT_RATE;
  return (full * dayRate) + (half * dayRate / 2) + (ot * otRate);
}

function weekRange(d) {
  const day = d.getDay(), diff = day === 0 ? -6 : 1 - day;
  const mon = new Date(d); mon.setDate(d.getDate() + diff);
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  return { mon, sat: sun };
}

// ── UNIFIED WEEKLY WAGE CALCULATION ──
function calculateWeeklyWages(attendanceData, advancesData, startDate, endDate) {
  // Ensure advancesData is always an array
  if (!Array.isArray(advancesData)) {
    console.warn('advancesData is not an array, defaulting to empty array:', advancesData);
    advancesData = [];
  }
  
  console.log('=== UNIFIED WEEKLY WAGE CALCULATION ===');
  console.log('Attendance Data:', attendanceData);
  console.log('Advances Data:', advancesData);
  console.log('Date Range:', startDate, 'to', endDate);
  
  // Filter attendance data between dates
  const weeklyAttendance = attendanceData.filter(item => {
    const date = new Date(item.date);
    return date >= new Date(startDate) && date <= new Date(endDate);
  });

  console.log('Weekly Attendance:', weeklyAttendance);

  // Calculate total wages
  const totalWages = weeklyAttendance.reduce((sum, item) => {
    return sum + item.amount;
  }, 0);

  // Calculate total advances
  const weeklyAdvances = advancesData.filter(item => {
    const date = new Date(item.date);
    return date >= new Date(startDate) && date <= new Date(endDate);
  });

  const totalAdvances = weeklyAdvances.reduce((sum, item) => {
    return sum + item.amount;
  }, 0);

  console.log('Total Wages:', totalWages);
  console.log('Total Advances:', totalAdvances);
  console.log('Final Amount:', totalWages - totalAdvances);
  console.log('====================================');

  return totalWages - totalAdvances;
}

// ── TRANSFORM DATA TO UNIFIED FORMAT ──
function transformAttendanceData() {
  const transformed = [];
  
  // Transform from window.allAttendances (database format)
  if (window.allAttendances) {
    window.allAttendances.forEach(record => {
      // Full day shifts
      if (record.fullDay > 0) {
        transformed.push({
          date: record.date,
          workerType: record.workerType,
          shiftType: 'full',
          count: record.fullDay,
          amount: (record.fullDay * (record.perDayWage || wages[record.workerType] || 0))
        });
      }
      
      // Half day shifts
      if (record.halfDay > 0) {
        transformed.push({
          date: record.date,
          workerType: record.workerType,
          shiftType: 'half',
          count: record.halfDay,
          amount: (record.halfDay * (record.perDayWage || wages[record.workerType] || 0) / 2)
        });
      }
      
      // OT shifts
      if (record.otHours > 0) {
        transformed.push({
          date: record.date,
          workerType: record.workerType,
          shiftType: 'ot',
          count: record.otHours,
          amount: (record.otHours * (record.otRate || OT_RATE || 0))
        });
      }
    });
  }
  
  console.log('Transformed Attendance Data:', transformed);
  return transformed;
}

// ── GET ADVANCES DATA ──
function getAdvancesData() {
  console.log('Advances Data:', advances);
  return advances;
}

// ── GET ADVANCES FOR DATE RANGE ──
function getAdvancesForRange(startDate, endDate, workerName = null) {
  if (!Array.isArray(advances)) {
    console.warn('advances is not an array, returning 0');
    return 0;
  }
  
  console.log('=== GET ADVANCES DEBUG ===');
  console.log('Date Range:', startDate, 'to', endDate);
  console.log('All advances in system:');
  advances.forEach((a, idx) => {
    console.log(`  [${idx}] Date: ${a.date}, Amount: ₹${a.amount}, Worker: ${a.workerName || a.note || 'Unknown'}, ID: ${a.id || a._id || 'No ID'}`);
  });
  
  // Remove duplicates by using unique IDs
  const uniqueAdvances = advances.filter((advance, index, self) => {
    const advanceId = advance.id || advance._id;
    return advanceId && self.findIndex(a => (a.id || a._id) === advanceId) === index;
  });
  
  console.log('\nUnique advances (duplicates removed):');
  uniqueAdvances.forEach((a, idx) => {
    console.log(`  [${idx}] Date: ${a.date}, Amount: ₹${a.amount}, Worker: ${a.workerName || a.note || 'Unknown'}, ID: ${a.id || a._id || 'No ID'}`);
  });
  
  let filteredAdvances = uniqueAdvances
    .filter(a => a.date >= startDate && a.date <= endDate);
  
  console.log('\nAdvances within date range:');
  filteredAdvances.forEach((a, idx) => {
    console.log(`  [${idx}] Date: ${a.date}, Amount: ₹${a.amount}, Worker: ${a.workerName || a.note || 'Unknown'}, ID: ${a.id || a._id || 'No ID'}`);
  });
  
  // If workerName is specified, filter by worker
  if (workerName) {
    filteredAdvances = filteredAdvances.filter(a => 
      (a.workerName || a.note || '').toLowerCase() === workerName.toLowerCase()
    );
    console.log('\nAfter worker filter:');
    filteredAdvances.forEach((a, idx) => {
      console.log(`  [${idx}] Date: ${a.date}, Amount: ₹${a.amount}, Worker: ${a.workerName || a.note || 'Unknown'}`);
    });
  }
  
  const totalAdvances = filteredAdvances
    .reduce((sum, adv) => sum + adv.amount, 0);
  
  console.log(`\nTotal advances sum: ₹${totalAdvances}`);
  console.log('=========================');
  
  return totalAdvances;
}

// ── GET WORKER ADVANCES ──
function getWorkerAdvances(workerName, startDate, endDate) {
  if (!Array.isArray(advances)) {
    return 0;
  }
  
  return advances
    .filter(a => a.date >= startDate && a.date <= endDate)
    .filter(a => (a.workerName || a.note || '').toLowerCase() === workerName.toLowerCase())
    .reduce((sum, adv) => sum + adv.amount, 0);
}

// ── UNIFIED WEEKLY CALCULATION (SINGLE SOURCE OF TRUTH) ──
function calculateWeeklySummary(weekStart) {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  
  const startDateStr = fmt(weekStart);
  const endDateStr = fmt(weekEnd);
  
  console.log('=== UNIFIED WEEKLY SUMMARY ===');
  console.log('Week Range:', startDateStr, 'to', endDateStr);
  
  // 1. Fetch attendance data for the week
  const attendanceData = transformAttendanceData();
  const weekAttendance = attendanceData.filter(item => 
    item.date >= startDateStr && item.date <= endDateStr
  );
  
  // 2. Calculate total wages from attendance
  const totalWages = weekAttendance.reduce((sum, item) => sum + item.amount, 0);
  
  // 3. Fetch advances for the week (remove duplicates)
  const uniqueAdvances = advances.filter((advance, index, self) => {
    const advanceId = advance.id || advance._id;
    return advanceId && self.findIndex(a => (a.id || a._id) === advanceId) === index;
  });
  
  const weekAdvances = uniqueAdvances.filter(a => 
    a.date >= startDateStr && a.date <= endDateStr
  );
  
  // 4. Calculate total advances
  const totalAdvance = weekAdvances.reduce((sum, item) => sum + item.amount, 0);
  
  // 5. Calculate net amount
  const netAmount = totalWages - totalAdvance;
  
  console.log('Calculation Results:');
  console.log('- Total Wages:', totalWages);
  console.log('- Total Advances:', totalAdvance);
  console.log('- Net Amount:', netAmount);
  console.log('========================');
  
  // 6. Return correct report
  return {
    totalWages,
    totalAdvance,
    netAmount,
    weekStart: startDateStr,
    weekEnd: endDateStr
  };
}

// ── WEEK RANGE HELPER ──
function getWeekRange(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  
  const start = new Date(d.setDate(diff));
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  
  return { start, end };
}

// ── REMOVED OLD FUNCTIONS - USE ONLY calculateWeeklySummary() ──
// All old functions like weekGross, weekAdvTotal, calcWage, cost, calcTotal are REMOVED
// Use ONLY calculateWeeklySummary() for ALL wage calculations

// ── Canonical cost helper: uses DB records (window.allAttendances) as single source of truth
function calcWageFromDB(tradeId, dateStr) {
  if (!window.allAttendances) return 0;
  let total = 0;
  window.allAttendances
    .filter(a => a.date === dateStr && a.workerType === tradeId)
    .forEach(m => {
      const full = Number(m.fullDay) || 0;
      const half = Number(m.halfDay) || 0;
      const ot = Number(m.otHours) || 0;
      const dayRate = Number(m.perDayWage) || wages[tradeId] || 0;
      const otRate = Number(m.otRate) || OT_RATE || 0;
      total += (full * dayRate) + (half * dayRate / 2) + (ot * otRate);
    });
  return total;
}

function calcShiftsFromDB(tradeId, dateStr) {
  if (!window.allAttendances) return 0;
  let shifts = 0;
  window.allAttendances
    .filter(a => a.date === dateStr && a.workerType === tradeId)
    .forEach(m => {
      shifts += (Number(m.fullDay) || 0) + (Number(m.halfDay) || 0) * 0.5;
    });
  return shifts;
}

// ── PAGE SWITCH ──
function showPage(name){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.bnav-btn').forEach(b=>b.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.remove('active'));
  
  document.getElementById('page-'+name).classList.add('active');
  const bnav = document.getElementById('nav-'+name);
  if(bnav) bnav.classList.add('active');
  const snav = document.getElementById('snav-'+name);
  if(snav) snav.classList.add('active');
  
  if(name==='dashboard') refreshAllAttendances().then(()=>buildDashboard());
  if(name==='mark')buildMarkPage();
  if(name==='advances') refreshAllAttendances().then(()=>buildAdvancesPage());
  if(name==='monthly') refreshAllAttendances().then(()=>buildMonthly());
}

// Fetch the full allAttendances list from server to keep dashboard & reports in sync
async function refreshAllAttendances() {
  try {
    const res = await fetch(`${API_BASE}/data?_t=${Date.now()}`);
    const data = await res.json();
    if (data.allAttendances) {
      window.allAttendances = data.allAttendances;
    }
    // Also re-sync local attendance map so mark page stays accurate
    if (data.attendance) {
      Object.entries(data.attendance).forEach(([ds, tradeMap]) => {
        if (!attendance[ds]) attendance[ds] = {};
        Object.entries(tradeMap).forEach(([tid, record]) => {
          // Only update if not currently being edited (preserve unsaved dirty state)
          if (!attendance[ds][tid] || !attendance[ds][tid].dirty) {
            attendance[ds][tid] = {
              p: record.p || 0,
              h: record.h || 0,
              ot: record.ot || 0,
              perDayWage: record.perDayWage || wages[tid],
              otRate: record.otRate || OT_RATE,
              proofImage: record.proofImage || null,
              description: record.description || "",
              _id: record._id,
              saved: true
            };
          }
        });
      });
    }
    if (data.advances) {
      advances = data.advances.map(a => ({
        ...a,
        id: a.id || a._id,
        workerName: a.workerName || a.note || ''
      }));
    }
  } catch(e) { console.error('refreshAllAttendances failed:', e); }
}

// ══════════════════════════════
// DASHBOARD
// ══════════════════════════════
function buildDashboard(){
  const d = new Date();
  d.setDate(d.getDate() + (dashWeekOffset * 7));
  const{mon,sat}=weekRange(d);
  const todayStr=fmt(new Date());
  
  console.log('=== DASHBOARD UNIFIED CALCULATION ===');
  console.log('Week Range:', fmt(mon), 'to', fmt(sat));
  
  // Use unified calculation (single source of truth)
  const summary = calculateWeeklySummary(mon);
  
  console.log('Dashboard Weekly Summary:', summary);
  console.log('======================================');

  // Update dashboard displays
  document.getElementById('dashGross').textContent='Total Wages: '+inr(summary.totalWages);
  document.getElementById('dashNet').textContent='Amount to Pay: '+inr(summary.netAmount);
  
  // Update or create advances display element
  let dashAdvEl = document.getElementById('dashAdvances');
  if (!dashAdvEl) {
    // Create advances element if it doesn't exist
    const summaryCard = document.querySelector('.summary-card');
    if (summaryCard) {
      dashAdvEl = document.createElement('div');
      dashAdvEl.id = 'dashAdvances';
      dashAdvEl.className = 'summary-amount';
      dashAdvEl.style.cssText = 'font-size:1.5rem;font-weight:800;color:#ef4444;';
      summaryCard.insertBefore(dashAdvEl, document.getElementById('dashNet'));
    }
  }
  if (dashAdvEl) {
    if (summary.totalAdvance > 0) {
      dashAdvEl.textContent = 'Cash Advances: -' + inr(summary.totalAdvance);
      dashAdvEl.style.display = 'block';
    } else {
      dashAdvEl.style.display = 'none';
    }
  }
  document.getElementById('dashRange').textContent=fmtS(mon)+' – '+fmtS(sat);
  document.getElementById('dashSatMsg').style.display=(dashWeekOffset===0 && isSat(new Date()))?'block':'none';

  let totP=0,totH=0,peakD='',peakN=0,totalLabor=0;
  const DN=['MON','TUE','WED','THU','FRI','SAT','SUN'];
  const wGrid=document.getElementById('weekGrid');
  wGrid.innerHTML='';

  for(let i=0;i<7;i++){
    const d=new Date(mon);d.setDate(mon.getDate()+i);
    const ds=fmt(d),isToday=ds===todayStr;
    let dp=0, dh=0, dc=0, dayLabor=0; const rowsMap = {};
    
    if (window.allAttendances) {
      const matches = window.allAttendances.filter(a => a.date === ds);
      matches.forEach(m => {
        let p = Number(m.fullDay) || 0;
        let h = Number(m.halfDay) || 0;
        let dayRate = Number(m.perDayWage) || 0;
        let dcT = p * dayRate + h * dayRate / 2;
        
        let label = m.workerLabel || TRADES.find(tr => tr.id === m.workerType)?.label || m.workerType;
        let id = m.workerType;
        let tConfig = TRADES.find(tr => tr.id === id) || { id, label, icon: 'help-circle', color: '#64748b' };
        
        if (!rowsMap[id]) rowsMap[id] = { t: tConfig, a: { p:0, h:0 } };
        rowsMap[id].a.p += p;
        rowsMap[id].a.h += h;
        
        dp += p; dh += h; dc += dcT;
        // Count unique labor (full + half shifts)
        dayLabor += p + h;
      });
    }
    
    const rows = Object.values(rowsMap).filter(r => r.a.p > 0 || r.a.h > 0);
    
    const dn=dp+dh;
    totP+=dp;totH+=dh;
    totalLabor += dayLabor;
    if(dn>peakN){peakN=dn;peakD=DN[i];}

    const tile=document.createElement('div');
    tile.className='day-tile'+(isToday?' today':'');
    tile.onclick=()=>{curDate=new Date(mon);curDate.setDate(mon.getDate()+i);setDate(curDate);showPage('mark');};
    let rHtml=rows.map(r=>`<div class="dt-row"><span class="dt-trade"><i data-lucide="${r.t.icon}" style="width:14px;height:14px;margin-right:4px;color:${r.t.color}"></i> ${r.t.label}</span><span class="dt-cnt">${r.a.p}${r.a.h>0?'+½':''}</span></div>`).join('');
    if(!rHtml)rHtml='<div class="empty-state" style="padding:10px; border:none; font-size:0.8rem;">Rest Day</div>';
    tile.innerHTML=`
      <div class="dt-head" style="display:flex; justify-content:space-between; margin-bottom:16px;">
        <div><div class="dt-name" style="font-weight:800; font-size:1.1rem;">${DN[i]}</div><div class="dt-date" style="font-size:0.85rem; color:var(--text-muted);">${fmtS(d)}</div></div>
        ${isToday?'<div class="today-dot" style="width:10px; height:10px; background:var(--primary); border-radius:50%; box-shadow:0 0 10px var(--primary)"></div>':''}
      </div>
      <div class="dt-content">
        ${rHtml}
        ${dn>0?`<div class="dt-footer" style="margin-top:16px; padding-top:12px; border-top:1px dashed var(--border); display:flex; justify-content:center; font-weight:700; font-size:0.9rem;"><span>${dn} Units</span></div>`:''}
      </div>`;
    wGrid.appendChild(tile);
  }

  document.getElementById('statPresent').textContent=totP;
  document.getElementById('statHalf').textContent=totH;
  document.getElementById('statPeak').textContent=peakD||'—';
  
  // Update labor count if element exists
  const laborCountEl = document.getElementById('statLabor');
  if (laborCountEl) {
    laborCountEl.textContent = totalLabor;
  }

  const tg=document.getElementById('tradeGrid');
  tg.innerHTML='';
  TRADES.forEach(t=>{
    let wp=0,wh=0,wc=0;
    for(let i=0;i<7;i++){
      const d=new Date(mon);d.setDate(mon.getDate()+i);
      const ds = fmt(d);
      
      if (window.allAttendances) {
        const matches = window.allAttendances.filter(a => a.date === ds && a.workerType === t.id);
        matches.forEach(m => {
          wp += Number(m.fullDay) || 0;
          wh += Number(m.halfDay) || 0;
        });
      }
    }
    wc = wp + wh;
    const c=document.createElement('div');c.className='tc';
    c.innerHTML=`
      <div class="tc-top" style="display:flex; align-items:center; gap:16px; margin-bottom:20px;">
        <div class="tc-icon" style="background:${t.color}15; color:${t.color}; width:48px; height:48px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:1.25rem;"><i data-lucide="${t.icon}"></i></div>
        <div>
           <div class="tc-name" style="font-weight:800; font-size:1.1rem;">${t.label}</div>
        </div>
      </div>
      <div class="tc-nums" style="display:grid; grid-template-columns:repeat(2, 1fr); gap:12px; margin-bottom:16px; text-align:center;">
        <div class="tcn"><div class="tcn-v" style="color:var(--secondary); font-weight:800; font-size:1.1rem;">${wp}</div><div class="tcn-l" style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase; font-weight:700;">Full</div></div>
        <div class="tcn"><div class="tcn-v" style="color:#f59e0b; font-weight:800; font-size:1.1rem;">${wh}</div><div class="tcn-l" style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase; font-weight:700;">Half</div></div>
      </div>
      `;
    tg.appendChild(c);
  });
  
  drawIcons();
}

function changeDashWeek(delta){
  dashWeekOffset += delta;
  refreshAllAttendances().then(() => buildDashboard());
}

function resetDashWeek(){
  dashWeekOffset = 0;
  refreshAllAttendances().then(() => buildDashboard());
}

// ══════════════════════════════
// MARK ATTENDANCE — Full CRUD per trade
// ══════════════════════════════
function buildMarkPage(){
  const ds=fmt(curDate);ensure(ds);
  const cont=document.getElementById('tradeContainer');
  cont.innerHTML='';

  document.getElementById('sundayNotice').style.display='none';
  document.getElementById('dailySummary').style.display='block';

  TRADES.forEach(t=>{
    const a=attendance[ds][t.id];
    // Always ensure current wages are populated if not existing in record
    if (a.perDayWage === undefined) a.perDayWage = wages[t.id];

    const isSaved = a.saved === true;
    const hasLabourCount = a.p > 0 || a.h > 0;
    const hasDescription = a.description && a.description.trim() !== '';
    const canSave = hasLabourCount && hasDescription;
    const total = calculateDayTotal(t.id, ds);
    
    const sec=document.createElement('div');
    sec.className='trade-sec' + (isSaved ? ' trade-saved' : '') + (hasLabourCount ? ' has-data' : '');
    sec.id='trade-'+t.id; // single consistent id (used by toggleSec, updateTradeSectionState, highlightPersonCard)
    sec.innerHTML=`
      <div class="ts-head" onclick="toggleSec('${t.id}')">
        <div class="ts-left">
          <div class="ts-icon-box" style="background:${t.color}15; color:${t.color}"><i data-lucide="${t.icon}"></i></div>
          <div>
            <div class="ts-name">${t.label} ${isSaved ? '<span class="saved-badge" style="background:#dcfce7; color:#166534; font-size:0.75rem; padding:2px 10px; border-radius:100px; margin-left:8px; display:inline-flex; align-items:center; gap:4px;"><i data-lucide="check" style="width:12px;"></i> Saved</span>' : ''}</div>
            <div class="ts-sub" id="sc-${t.id}">${a.p+a.h} on site</div>
          </div>
        </div>
        <div class="ts-chips" style="display:flex; align-items:center; gap:8px;">
          <button type="button" class="btn-icon camera-btn" onclick="openProofPicker(event, '${t.id}')" title="Upload Photo Proof" style="border:1.5px solid var(--border); background:var(--background); width:32px; height:32px; border-radius:50%; cursor:pointer; color:var(--text-main); display:flex; align-items:center; justify-content:center; padding:0; outline:none; transition:all 0.2s;">
            <i data-lucide="camera" style="width:14px; color:var(--text-main);"></i>
          </button>
          <span class="ts-status ${hasLabourCount ? 'active' : ''}" id="status-${t.id}">${hasLabourCount ? 'Active' : 'Not Marked'}</span>
          <i data-lucide="chevron-down" class="chevron" id="chev-${t.id}" style="width:20px; transition:transform 0.3s;"></i>
        </div>
      </div>
      <div class="ts-body">

        <div class="stepper-container">
          <div class="stepper-item">
            <div class="stepper-title"><i data-lucide="sun" style="width:16px;"></i> Full Shift</div>
            <div class="stepper-ctrl">
              <button class="s-btn" onclick="chg('${t.id}','p',-1)">−</button>
              <div class="s-val ${a.p === 0 ? 'zero' : 'positive'}" id="vp-${t.id}">${a.p}</div>
              <button class="s-btn" onclick="chg('${t.id}','p',1)">+</button>
            </div>
          </div>
          <div class="stepper-item">
            <div class="stepper-title"><i data-lucide="cloud-sun" style="width:16px;"></i> Half Shift</div>
            <div class="stepper-ctrl">
              <button class="s-btn" onclick="chg('${t.id}','h',-1)">−</button>
              <div class="s-val ${a.h === 0 ? 'zero' : 'positive'}" id="vh-${t.id}">${a.h}</div>
              <button class="s-btn" onclick="chg('${t.id}','h',1)">+</button>
            </div>
          </div>
        </div>
        
        <div class="proof-preview" id="proof-preview-${t.id}" style="display:${a.proofImage ? 'flex' : 'none'}; align-items:center; gap:12px; margin-top:20px; padding:12px; border:1px solid var(--border); border-radius:12px; background:var(--background);">
          <img id="proof-img-${t.id}" src="${a.proofImage || ''}" style="width:60px; height:60px; border-radius:8px; object-fit:cover; border:1px solid #e2e8f0;">
          <div style="flex:1;">
            <div style="font-size:0.85rem; font-weight:700; color:var(--text-main);">Site Photo Proof</div>
            <div style="font-size:0.75rem; color:#ef4444; cursor:pointer; font-weight:600; margin-top:4px;" onclick="removeProof('${t.id}')">Remove Image</div>
          </div>
        </div>
        
        <!-- Quick Actions -->
        <div class="quick-actions">
          <button class="quick-action-btn" onclick="quickSetFullShift('${t.id}')">
            <i data-lucide="check-circle"></i> Full Day
          </button>
          <button class="quick-action-btn" onclick="quickSetHalfShift('${t.id}')">
            <i data-lucide="minus-circle"></i> Half Day
          </button>
          <button class="quick-action-btn" onclick="clearAttendance('${t.id}')">
            <i data-lucide="x-circle"></i> Clear
          </button>
        </div>
        

        <!-- Description Box - Only enabled after labour count is entered -->
        <div class="description-box" style="margin-top:20px; padding:16px; background:${hasLabourCount ? '#f8fafc' : '#f1f5f9'}; border:1px solid ${hasLabourCount ? '#e0f2fe' : '#e2e8f0'}; border-radius:12px; opacity:${hasLabourCount ? '1' : '0.6'};">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
            <i data-lucide="file-text" style="width:16px; color:${hasLabourCount ? '#0ea5e9' : '#94a3b8'};"></i>
            <span style="font-weight:700; color:${hasLabourCount ? '#0f766e' : '#64748b'}; font-size:0.9rem;">
              ${hasLabourCount ? 'Notes / Description *' : 'Step 2: Add Description'}
            </span>
          </div>
          ${!hasLabourCount ? `<div style="font-size:0.8rem; color:#64748b; margin-bottom:8px;">Enter labour count first to enable description</div>` : ''}
          <textarea 
            id="desc-${t.id}" 
            placeholder="${hasLabourCount ? 'Enter work details (required)...' : 'Enter labour count first...'}"
            style="width:100%; min-height:60px; padding:12px; border:1px solid ${hasLabourCount ? '#d1d5db' : '#e2e8f0'}; border-radius:8px; font-size:0.9rem; resize:vertical; font-family:inherit; background:${hasLabourCount ? 'white' : '#f8fafc'}; color:var(--text-main);"
            oninput="syncDescription('${t.id}')"
            ${!hasLabourCount ? 'disabled' : ''}
          >${a.description || ''}</textarea>
          ${hasLabourCount && !hasDescription ? `<div style="font-size:0.75rem; color:#ef4444; margin-top:6px; font-weight:600;">⚠️ Description is required before saving</div>` : ''}
        </div>
        
        <!-- Save Button - Only shown when both count and description are filled -->
        ${canSave || isSaved ? `
        <div class="trade-actions" id="ta-${t.id}" style="display:flex; gap:12px; margin-top:24px;">
          <button class="btn ${isSaved ? 'btn-secondary' : 'btn-primary'} btn-block" id="saveBtn-${t.id}" onclick="validateAndSave('${t.id}')">
            <i data-lucide="${isSaved ? 'refresh-cw' : 'save'}"></i>
            ${isSaved ? 'Update Records' : 'Save Attendance'}
          </button>
          ${isSaved ? `<button class="btn btn-secondary" onclick="deleteTradeAttendance('${t.id}')" style="color:#ef4444; border-color:#fee2e2;"><i data-lucide="trash-2"></i></button>` : ''}
        </div>
        ` : `
        <div style="margin-top:24px; padding:16px; background:#f1f5f9; border:1px dashed #cbd5e1; border-radius:12px; text-align:center; color:#64748b; font-size:0.9rem;">
          <i data-lucide="lock" style="width:16px; margin-bottom:8px;"></i>
          <div>Complete all steps to unlock save</div>
          <div style="font-size:0.75rem; margin-top:4px;">Step 1: Labour count → Step 2: Description</div>
        </div>
        `}
      </div>`;
    cont.appendChild(sec);
  });
  refreshSummary();
  buildPeopleOverview();
  drawIcons();
}

function validateAndSave(tid) {
  const ds = fmt(curDate);
  const a = attendance[ds][tid];
  
  // Force sync value from DOM just in case oninput was missed or delayed
  const descEl = document.getElementById(`desc-${tid}`);
  if (descEl) {
    a.description = descEl.value;
  }
  
  // Validate description is filled
  if (!a.description || a.description.trim() === '') {
    showToast('⚠️ Description is required. Please enter work details before saving.', 'error');
    // Highlight the description field
    if (descEl) {
      descEl.style.borderColor = '#ef4444';
      descEl.focus();
      setTimeout(() => {
        if (descEl) descEl.style.borderColor = '#d1d5db';
      }, 3000);
    }
    return;
  }
  
  // All validations passed, proceed with save
  saveTradeAttendance(tid);
}

function syncDescription(tid) {
  const ds = fmt(curDate);
  if (!attendance[ds]) attendance[ds] = {};
  if (!attendance[ds][tid]) attendance[ds][tid] = {};
  
  const descEl = document.getElementById(`desc-${tid}`);
  if (descEl) {
    attendance[ds][tid].description = descEl.value;
    
    // Enable save button if both count and description exist
    const a = attendance[ds][tid];
    const hasLabourCount = a.p > 0 || a.h > 0;
    const hasDescription = a.description && a.description.trim() !== '';
    if (hasLabourCount && hasDescription) {
      // Just visually update the button state without completely rebuilding the page
      updateTradeButtons(tid);
    }
  }
}

function updateDescription(tid) {
  syncDescription(tid);
  buildMarkPage();
}

function chg(tid,type,delta){
  const ds=fmt(curDate);
  let v=(attendance[ds][tid][type]||0)+delta;
  if(v<0)v=0;
  attendance[ds][tid][type]=v;
  
  // Enhanced visual feedback
  const valueEl = document.getElementById(`v${type}-${tid}`);
  const stepperItem = valueEl.closest('.stepper-item');
  
  // Add animation class
  valueEl.classList.remove('zero', 'positive');
  if(v === 0) {
    valueEl.classList.add('zero');
  } else {
    valueEl.classList.add('positive');
    stepperItem.classList.add('active');
    setTimeout(() => stepperItem.classList.remove('active'), 300);
  }
  
  valueEl.textContent = v;
  updateTradeSectionState(tid, ds);
  updateRealtimeUI(tid, ds);
  buildPeopleOverview();
  
  // Rebuild page to enable description field when count > 0
  buildMarkPage();
}

function updateRealtimeUI(tid, ds) {
  const a = attendance[ds][tid];
  const total = calculateDayTotal(tid, ds);
  const hasData = a.p > 0 || a.h > 0;
  
  document.getElementById('sc-'+tid).textContent=(a.p+a.h)+' on site';
// ... (rest of the code remains the same)
  
  // Update save/update button state
  updateTradeButtons(tid);
  
  refreshSummary();
}

// New function to update trade section visual state
function updateTradeSectionState(tid, ds) {
  const a = attendance[ds][tid];
  const hasData = a.p > 0 || a.h > 0 || (a.ot||0) > 0;
  const tradeSection = document.getElementById(`trade-${tid}`);
  
  if (tradeSection) {
    if (hasData) {
      tradeSection.classList.add('has-data');
    } else {
      tradeSection.classList.remove('has-data');
    }
  }
}

// ── IMAGE PROOF HANDLING ──
function openProofPicker(event, tid) {
  event.stopPropagation();
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  fileInput.capture = "environment";
  fileInput.onchange = (e) => {
    const file = e.target.files[0];
    if(!file) return;
    compressAndSaveImage(file, tid);
  };
  fileInput.click();
}

function compressAndSaveImage(file, tid) {
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const MAX_WIDTH = 800; // max width for db storage
      let width = img.width;
      let height = img.height;
      if (width > MAX_WIDTH) {
        height = Math.round((height * MAX_WIDTH) / width);
        width = MAX_WIDTH;
      }
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      
      const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6); // 60% quality
      
      const ds = fmt(curDate);
      if(!attendance[ds][tid]) attendance[ds][tid] = {p:0,h:0,ot:0, saved:false};
      attendance[ds][tid].proofImage = compressedBase64;
      if(attendance[ds][tid].saved) attendance[ds][tid].dirty = true;
      
      // Update UI
      const previewCont = document.getElementById(`proof-preview-${tid}`);
      const imgEl = document.getElementById(`proof-img-${tid}`);
      if(previewCont && imgEl) {
         imgEl.src = compressedBase64;
         previewCont.style.display = 'flex';
      }
      
      updateTradeButtons(tid);
      showToast('Photo attached', 'success');
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}

function removeProof(tid) {
  const ds = fmt(curDate);
  if(attendance[ds] && attendance[ds][tid]) {
    attendance[ds][tid].proofImage = null;
    if(attendance[ds][tid].saved) attendance[ds][tid].dirty = true;
  }
  
  const previewCont = document.getElementById(`proof-preview-${tid}`);
  if(previewCont) previewCont.style.display = 'none';
  
  updateTradeButtons(tid);
  showToast('Photo removed', 'info');
}

// Enhanced quick action functions
function quickSetFullShift(tid) {
  const ds = fmt(curDate);

  attendance[ds][tid].p = 1;
  attendance[ds][tid].h = 0;
  
  // Update UI
  ['p', 'h'].forEach(type => {
    const valueEl = document.getElementById(`v${type}-${tid}`);
    const stepperItem = valueEl.closest('.stepper-item');
    
    valueEl.classList.remove('zero', 'positive');
    if(attendance[ds][tid][type] > 0) {
      valueEl.classList.add('positive');
    } else {
      valueEl.classList.add('zero');
    }
    
    valueEl.textContent = attendance[ds][tid][type] || 0;
  });
  
  updateTradeSectionState(tid, ds);
  updateRealtimeUI(tid, ds);
  buildPeopleOverview();
  
  // Rebuild page to enable description field
  buildMarkPage();
}

function quickSetHalfShift(tid) {
  const ds = fmt(curDate);
  attendance[ds][tid].p = 0;
  attendance[ds][tid].h = 1;
  
  // Update UI
  ['p', 'h'].forEach(type => {
    const valueEl = document.getElementById(`v${type}-${tid}`);
    const stepperItem = valueEl.closest('.stepper-item');
    
    valueEl.classList.remove('zero', 'positive');
    if(attendance[ds][tid][type] > 0) {
      valueEl.classList.add('positive');
    } else {
      valueEl.classList.add('zero');
    }
    
    valueEl.textContent = attendance[ds][tid][type] || 0;
  });
  
  updateTradeSectionState(tid, ds);
  updateRealtimeUI(tid, ds);
  buildPeopleOverview();
  
  // Rebuild page to enable description field
  buildMarkPage();
}

function clearAttendance(tid) {
  const ds = fmt(curDate);
  attendance[ds][tid].p = 0;
  attendance[ds][tid].h = 0;
  attendance[ds][tid].description = '';
  
  // Update UI
  ['p', 'h'].forEach(type => {
    const valueEl = document.getElementById(`v${type}-${tid}`);
    valueEl.classList.remove('positive');
    valueEl.classList.add('zero');
    valueEl.textContent = '0';
  });
  
  updateTradeSectionState(tid, ds);
  updateRealtimeUI(tid, ds);
  buildPeopleOverview();
  showToast('Attendance cleared', 'info');
  
  // Rebuild page to disable description field
  buildMarkPage();
}

function updateTradeButtons(tid) {
  const ds = fmt(curDate);
  const a = attendance[ds][tid];
  const isSaved = a.saved === true;
  const hasData = a.p > 0 || a.h > 0 || (a.description && a.description.trim() !== '');
  const isDirty = a.dirty === true;
  
  const actionsEl = document.getElementById('ta-'+tid);
  if (!actionsEl) return;
  
  let btnLabel, btnClass, btnIcon;
  if (isSaved && isDirty) {
    btnLabel = 'Update'; btnClass = 'btn-update pulse-update'; btnIcon = 'refresh-cw';
  } else if (isSaved) {
    btnLabel = 'Update'; btnClass = 'btn-update'; btnIcon = 'refresh-cw';
  } else {
    btnLabel = 'Save Attendance'; btnClass = 'btn-save'; btnIcon = 'save';
  }
  
  actionsEl.innerHTML = `
    <button class="btn ${btnClass} btn-block" id="saveBtn-${tid}" onclick="validateAndSave('${tid}')" ${!hasData && !isSaved ? 'disabled' : ''} style="height:54px;">
      <i data-lucide="${btnIcon}"></i> ${btnLabel}
    </button>
    ${isSaved ? `<button class="btn btn-secondary" onclick="deleteTradeAttendance('${tid}')" style="color:#ef4444; border-color:#fee2e2;"><i data-lucide="trash-2"></i></button>` : ''}
  `;
  drawIcons();
}

// ── SAVE per trade ──
async function saveTradeAttendance(tid) {
  console.log('=== SAVE ATTENDANCE DEBUG START ===');
  console.log('Save button clicked for:', tid);
  console.log('Current date:', curDate);
  
  const ds = fmt(curDate);
  console.log('Formatted date:', ds);
  
  if (!attendance[ds]) {
    console.error('No attendance data for date:', ds);
    showToast('No attendance data found for this date', 'error');
    return;
  }
  
  const a = attendance[ds][tid];
  console.log('Attendance data for trade:', a);
  
  if (!a) {
    console.error('No attendance data for trade:', tid);
    showToast('No attendance data found for this trade', 'error');
    return;
  }
  
  const t = TRADES.find(x => x.id === tid);
  console.log('Trade info:', t);
  
  const total = calculateDayTotal(tid, ds);
  console.log('Calculated total:', total);
  
  console.log('Attendance data:', a);
  console.log('Current project ID:', curProjectId);
  
  const hasData = a.p > 0 || a.h > 0 || (a.description && a.description.trim() !== '');
  if (!hasData) {
    // Zero data means we should either delete the record or ignore if unsaved!
    if (a._id) {
      deleteTradeAttendance(tid);
    }
    return;
  }
  
  const payload = {
    workerType: tid,
    workerLabel: t.label,
    date: ds,
    fullDay: a.p,
    halfDay: a.h,
    perDayWage: a.perDayWage,
    totalAmount: total,
    proofImage: a.proofImage || null,
    description: a.description || '',
    projectId: curProjectId || 'default-project'
  };
  
  console.log('Payload to send:', payload);
  
  try {
    // Always use POST for create/update (backend handles both)
    console.log('Sending POST request to:', `${API_BASE}/attendance`);
    console.log('Payload:', payload);
    const res = await fetch(`${API_BASE}/attendance`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    
    console.log('Response status:', res.status, res.statusText);
    console.log('Response headers:', [...res.headers.entries()]);
    
    if (!res.ok) {
      const errorText = await res.text();
      console.error('Error response:', errorText);
      showToast(`Failed to save: ${errorText || res.statusText}`, 'error');
      return;
    }
    
    const data = await res.json();
    console.log('Response data:', data);
    
    if (data.success) {
      // Update local state with server response
      attendance[ds][tid].saved = true;
      attendance[ds][tid].dirty = false;
      if (data.data && data.data._id) {
        attendance[ds][tid]._id = data.data._id;
        
        // Update global multi-project memory pool for dashboard instantly
        if (!window.allAttendances) window.allAttendances = [];
        const existIdx = window.allAttendances.findIndex(x => x._id === data.data._id);
        if (existIdx !== -1) {
          window.allAttendances[existIdx] = data.data;
        } else {
          window.allAttendances.push(data.data);
        }
      }
      
      // Update UI
      const secEl = document.getElementById('s-'+tid);
      if (secEl) secEl.classList.add('trade-saved');
      
      // Update the name area to show saved badge
      const nameArea = secEl?.querySelector('.ts-name');
      if (nameArea && !nameArea.querySelector('.saved-badge')) {
        nameArea.innerHTML = `${t.label} <span class="saved-badge"><i data-lucide="check-circle" style="width:14px;height:14px;vertical-align:middle;margin-right:4px;"></i>Saved</span>`;
      }
      
      updateTradeButtons(tid);
      drawIcons();

      // Refresh the Daily Cost Summary at the bottom immediately
      refreshSummary();

      // Highlight and refresh the people overview cards
      highlightPersonCard(tid);
      buildPeopleOverview();
      
      // Rebuild page to show Update button instead of Save
      buildMarkPage();
      
      showToast(`${t.label} attendance saved — ${inr(total)}`);
    } else {
      console.error('Save failed:', data);
      showToast(data.error || 'Failed to save', 'error');
    }
  } catch(e) {
    console.error('Network error:', e);
    showToast('Network error — could not save', 'error');
  }
}

// Function to highlight a person card when it's updated
function highlightPersonCard(tid) {
  // Find the person card for this trade using data attribute
  const personCard = document.querySelector(`.person-card[data-trade-id="${tid}"]`);
  
  if (personCard) {
    // Add highlight animation
    personCard.style.transition = 'all 0.3s ease';
    personCard.style.transform = 'scale(1.02)';
    personCard.style.boxShadow = '0 0 20px rgba(34, 197, 94, 0.4)';
    personCard.style.borderColor = '#22c55e';
    
    // Add a pulse effect
    personCard.style.animation = 'pulse-green 1s ease-in-out';
    
    // Remove the highlight after 2 seconds
    setTimeout(() => {
      personCard.style.transform = '';
      personCard.style.boxShadow = '';
      personCard.style.borderColor = '';
      personCard.style.animation = '';
    }, 2000);
    
    // Scroll to the person card if it's not visible
    personCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

// ── DELETE per trade ──
async function deleteTradeAttendance(tid) {
  const ds = fmt(curDate);
  const a = attendance[ds][tid];
  const t = TRADES.find(x => x.id === tid);
  
  if (!a._id) {
    showToast('No saved record to delete', 'error');
    return;
  }
  
  if (!confirm(`Delete ${t.label} attendance for ${ds}? This cannot be undone.`)) return;
  
  try {
    const res = await fetch(`${API_BASE}/attendance/${a._id}`, { method: 'DELETE' });
    const data = await res.json();
    
    if (res.ok) {
      if (window.allAttendances) {
        window.allAttendances = window.allAttendances.filter(record => record._id !== a._id);
      }
      attendance[ds][tid] = { p:0, h:0, saved:false, _id:null };
      // Instead of full rebuild Mark Page, softly update the specific parts
      updateTradeSectionState(tid, ds);
      updateRealtimeUI(tid, ds);
      buildPeopleOverview();
      showToast(`${t.label} attendance deleted`);
    } else {
      showToast(data.error || 'Failed to delete', 'error');
    }
  } catch(e) {
    console.error(e);
    showToast('Network error — could not delete', 'error');
  }
}

function refreshSummary(){
  // Removed amount summary functionality as requested
}

function buildPeopleOverview(){
  const el=document.getElementById('peopleOverview');
  const ds=fmt(curDate);
  
  // Calculate summary statistics
  let totalPeople = 0;
  let activePeople = 0;
  let totalEarnings = 0;
  
  TRADES.forEach(t => {
    const a=attendance[ds][t.id] || {p:0,h:0,description:''};
    const hasData = a.p > 0 || a.h > 0;
    if (hasData) {
      activePeople++;
      totalEarnings += calculateDayTotal(t.id, ds);
    }
    totalPeople++;
  });
  
  // Build summary bar
  let summaryHTML = `
    <div class="people-summary">
      <div class="summary-stat">
        <div class="summary-value">${totalPeople}</div>
        <div class="summary-label">Total Team</div>
      </div>
      <div class="summary-stat">
        <div class="summary-value">${activePeople}</div>
        <div class="summary-label">Active Today</div>
      </div>

    </div>
    <div class="people-grid">
  `;
  
  // Build person cards
  TRADES.forEach(t => {
    const a=attendance[ds][t.id] || {p:0,h:0,description:''};
    const hasData = a.p > 0 || a.h > 0;
    const total = calculateDayTotal(t.id, ds);
    const totalShifts = a.p + a.h;
    
    summaryHTML += `
      <div class="person-card ${hasData ? 'has-data' : ''}" data-trade-id="${t.id}">
        <div class="person-header">
          <div class="person-avatar">
            <i data-lucide="${t.icon}"></i>
          </div>
          <div class="person-info">
            <div class="person-name">${t.label}</div>
            <div class="person-role">${hasData ? 'Active Today' : 'Not Marked'}</div>
          </div>
        </div>
        
        <div class="person-stats">
          <div class="stat-item">
            <div class="stat-value">${a.p}</div>
            <div class="stat-label">Full</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">${a.h}</div>
            <div class="stat-label">Half</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">${a.ot||0}</div>
            <div class="stat-label">OT</div>
          </div>
        </div>
        

        
        <div class="person-actions">
          <button class="action-btn" onclick="quickSetFullShift('${t.id}')">
            <i data-lucide="check-circle"></i> Full
          </button>
          <button class="action-btn" onclick="quickSetHalfShift('${t.id}')">
            <i data-lucide="minus-circle"></i> Half
          </button>
          <button class="action-btn" onclick="clearAttendance('${t.id}')">
            <i data-lucide="x-circle"></i> Clear
          </button>
        </div>
      </div>
    `;
  });
  
  summaryHTML += '</div>';
  el.innerHTML = summaryHTML;
  drawIcons();
}
function updateWage(id,val){wages[id]=parseInt(val)||0;saveW();buildMarkPage();}

async function setDate(d){
  curDate = d;
  const ds = fmt(d);
  document.getElementById('datePicker').value = ds;
  const pill = document.getElementById('dayPill');
  pill.textContent = dayN(d).substring(0, 3).toUpperCase();
  pill.className = 'day-pill';
  
  // Explicitly fetch data for the selected date to ensure persistence
  await fetchAttendance(ds);
  buildMarkPage();
}

function setProject(id) {
  curProjectId = id;
  const ds = fmt(curDate);
  fetchAttendance(ds);
  buildMarkPage();
}

document.getElementById('datePicker').addEventListener('change', e => setDate(parseD(e.target.value)));

// Add error handling for navigation buttons
const prevDayBtn = document.getElementById('prevDay');
if (prevDayBtn) {
  prevDayBtn.addEventListener('click', () => { 
    const d = new Date(curDate); 
    d.setDate(d.getDate() - 1); 
    setDate(d); 
  });
}

const nextDayBtn = document.getElementById('nextDay');
if (nextDayBtn) {
  nextDayBtn.addEventListener('click', () => { 
    const d = new Date(curDate); 
    d.setDate(d.getDate() + 1); 
    setDate(d); 
  });
}

// ══════════════════════════════
// ADVANCES (Full CRUD + Filters)
// ══════════════════════════════
function buildAdvancesPage(){
  const sel=document.getElementById('advTrade');
  sel.innerHTML='<option value="">— Select Trade —</option>';
  TRADES.forEach(t=>{sel.innerHTML+=`<option value="${t.id}">${t.label}</option>`;});
  document.getElementById('advDate').value=fmt(new Date());
  
  const filterPeriod = document.getElementById('advFilterPeriod');
  document.getElementById('customDateRange').style.display = filterPeriod.value === 'custom' ? 'flex' : 'none';
  
  renderAdvances();
}

function getFilteredAdvances() {
  const period = document.getElementById('advFilterPeriod').value;
  const workerSearch = document.getElementById('advFilterWorker').value.trim().toLowerCase();
  
  let filtered = [...advances];
  
  if (period === 'week') {
    const {mon, sat} = weekRange(new Date());
    const ms = fmt(mon), ss = fmt(sat);
    filtered = filtered.filter(a => a.date >= ms && a.date <= ss);
  } else if (period === 'month') {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    filtered = filtered.filter(a => a.date >= fmt(first) && a.date <= fmt(last));
  } else if (period === 'custom') {
    const from = document.getElementById('advFilterFrom').value;
    const to = document.getElementById('advFilterTo').value;
    if (from && to) {
      filtered = filtered.filter(a => a.date >= from && a.date <= to);
    }
  }
  
  if (workerSearch) {
    filtered = filtered.filter(a => (a.workerName || a.note || '').toLowerCase().includes(workerSearch));
  }
  
  return filtered;
}

function applyAdvanceFilters() {
  const filterPeriod = document.getElementById('advFilterPeriod').value;
  document.getElementById('customDateRange').style.display = filterPeriod === 'custom' ? 'flex' : 'none';
  renderAdvances();
}

function renderAdvances(){
  console.log('=== RENDER ADVANCES DEBUG ===');
  console.log('Current advances array:', advances);
  console.log('Advances length:', advances.length);
  
  const filtered = getFilteredAdvances();
  
  const workerTotals = {};
  const workerAdvances = {};
  filtered.forEach(a => {
    const name = a.workerName || a.note || 'Unknown';
    workerTotals[name] = (workerTotals[name] || 0) + a.amount;
    workerAdvances[name] = (workerAdvances[name] || 0) + a.amount;
  });
  
  const summaryEl = document.getElementById('advWorkerSummary');
  if (Object.keys(workerTotals).length > 0) {
    summaryEl.innerHTML = Object.entries(workerTotals).map(([name, total]) => {
      return `
      <div class="worker-chip" style="background:white; border:1px solid var(--border); border-radius:12px; padding:12px 20px; display:flex; justify-content:space-between; align-items:center; box-shadow:var(--shadow);">
        <div class="worker-chip-name" style="font-weight:700; display:flex; align-items:center; gap:8px; font-size:0.9rem;"><i data-lucide="user" style="width:16px; color:var(--primary)"></i> ${name}</div>
        <div class="worker-chip-amount" style="font-weight:800; color:#ef4444; font-size:1rem;">Advance: ${inr(total)}</div>
      </div>
    `;
    }).join('');
  } else {
    summaryEl.innerHTML = '';
  }

  const list=document.getElementById('advList');
  const sorted=[...filtered].sort((a,b)=>b.date.localeCompare(a.date));
  if(!sorted.length){
    list.innerHTML='<div class="empty-state"><div class="empty-state-icon"><i data-lucide="inbox" style="width:48px;height:48px;"></i></div><div class="empty-state-text">No advances found for the selected period.</div></div>';
    drawIcons();
    return;
  }
  list.innerHTML=sorted.map(a=>{
    const t=TRADES.find(x=>x.id===a.trade)||{icon:'help-circle',label:a.trade,color:'gray'};
    const displayName = a.workerName || a.note || '';
    return`<div class="adv-item" style="background:white; border:1px solid var(--border); border-radius:16px; padding:20px 24px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; box-shadow:var(--shadow); transition:transform 0.2s;">
      <div class="adv-info">
        <div class="adv-name" style="font-weight:800; font-size:1.1rem; display:flex; align-items:center; gap:10px;"><i data-lucide="${t.icon}" style="width:18px; color:${t.color}"></i> ${t.label}${displayName?` <span style="font-weight:500; color:var(--text-muted); padding:0 8px; border-left:1px solid var(--border); margin-left:8px;">${displayName}</span>`:''}</div>
        <div class="adv-meta" style="font-size:0.85rem; color:var(--text-muted); margin-top:4px; display:flex; align-items:center; gap:6px;"><i data-lucide="calendar" style="width:14px;"></i> ${a.date}</div>
      </div>
      <div style="display:flex; align-items:center; gap:24px;">
        <div class="adv-amount" style="font-weight:800; font-size:1.25rem; color:#ef4444;">-${inr(a.amount)}</div>
        <div class="adv-actions" style="display:flex; gap:8px;">
          <button class="edit-btn" onclick="openEditModal('${a.id}')" title="Edit" style="border:none; background:#f1f5f9; width:40px; height:40px; border-radius:10px; cursor:pointer; color:var(--text-main);"><i data-lucide="pencil" style="width:18px;"></i></button>
          <button class="del-btn" onclick="delAdv('${a.id}')" title="Delete" style="border:none; background:#fee2e2; width:40px; height:40px; border-radius:10px; cursor:pointer; color:#ef4444;"><i data-lucide="trash-2" style="width:18px;"></i></button>
        </div>
      </div>
    </div>`;
  }).join('');
  drawIcons();
}

async function addAdvance(){
  try {
    console.log('=== ADD ADVANCE DEBUG START ===');
    
    // Ensure advances array exists
    if (!Array.isArray(advances)) {
      console.error('Advances array not initialized, creating new array');
      advances = [];
    }
    
    const trade  = document.getElementById('advTrade').value;
    const workerName = document.getElementById('advWorkerName').value.trim();
    const date   = document.getElementById('advDate').value;
    const amount = parseFloat(document.getElementById('advAmount').value)||0;
    
    console.log('Form data:', { trade, workerName, date, amount });
    
    if(!trade){showToast('Please select a trade.','error');return;}
    if(!workerName){showToast('Please enter a worker name.','error');return;}
    if(!date){showToast('Please select a date.','error');return;}
    if(amount<=0){showToast('Amount must be greater than 0.','error');return;}
    
    const newAdv = {id:Date.now().toString(),trade,workerName,date,amount};
    console.log('New advance object:', newAdv);
    
    // Add to advances array
    advances.push(newAdv);
    console.log('Advance added to array. New length:', advances.length);
    
    // Clear form
    document.getElementById('advAmount').value='';
    document.getElementById('advWorkerName').value='';
    
    // Render updates
    console.log('Calling renderAdvances...');
    renderAdvances();
    
    showToast(`Advance of ${inr(amount)} added for ${workerName}`);
    
    // Save to API
    console.log('Sending to API:', `${API_BASE}/advances`);
    try{
      const res = await fetch(`${API_BASE}/advances`,{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(newAdv)
      });
      
      console.log('API Response status:', res.status);
      
      if (res.ok) {
        console.log('Advance saved to server successfully');
      } else {
        const errorText = await res.text();
        console.error('API Error:', errorText);
        showToast('Warning: Advance saved locally but not to server', 'warning');
      }
    }catch(apiError){
      console.error('API call failed:', apiError);
      showToast('Warning: Advance saved locally only', 'warning');
    }
    
    console.log('=== ADD ADVANCE DEBUG END ===');
  } catch (error) {
    console.error('CRITICAL ERROR in addAdvance:', error);
    showToast('Error adding advance: ' + error.message, 'error');
  }
}

async function delAdv(id){
  const originalAdvances = [...advances];
  advances = advances.filter(a => String(a.id) !== String(id));
  renderAdvances(); 
  
  try {
    const res = await fetch(`${API_BASE}/advances/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Advance deleted successfully');
    } else {
      const data = await res.json();
      showToast(data.message || 'Error deleting advance', 'error');
      // Revert local state if failed
      advances = originalAdvances;
      renderAdvances();
    }
  } catch(e) {
    console.error(e);
    showToast('Network error', 'error');
    advances = originalAdvances;
    renderAdvances();
  }
}

// ── Edit Modal ──
function openEditModal(id) {
  const adv = advances.find(a => a.id === id);
  if (!adv) return;
  
  document.getElementById('editAdvId').value = id;
  const sel = document.getElementById('editAdvTrade');
  sel.innerHTML = '<option value="">— Select Trade —</option>';
  TRADES.forEach(t => { sel.innerHTML += `<option value="${t.id}"${t.id===adv.trade?' selected':''}>${t.label}</option>`; });
  
  document.getElementById('editAdvWorkerName').value = adv.workerName || adv.note || '';
  document.getElementById('editAdvDate').value = adv.date;
  document.getElementById('editAdvAmount').value = adv.amount;
  
  document.getElementById('editModal').style.display = 'flex';
  drawIcons();
}

function closeEditModal(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('editModal').style.display = 'none';
}

async function saveEditAdvance() {
  const id = document.getElementById('editAdvId').value;
  const trade = document.getElementById('editAdvTrade').value;
  const workerName = document.getElementById('editAdvWorkerName').value.trim();
  const date = document.getElementById('editAdvDate').value;
  const amount = parseFloat(document.getElementById('editAdvAmount').value) || 0;
  
  if (!trade) { showToast('Please select a trade.', 'error'); return; }
  if (!workerName) { showToast('Please enter a worker name.', 'error'); return; }
  if (!date) { showToast('Please select a date.', 'error'); return; }
  if (amount <= 0) { showToast('Amount must be greater than 0.', 'error'); return; }
  
  const idx = advances.findIndex(a => a.id === id);
  if (idx !== -1) {
    advances[idx] = { ...advances[idx], trade, workerName, date, amount };
  }
  
  closeEditModal();
  renderAdvances();
  showToast('Advance updated successfully');
  
  try {
    await fetch(`${API_BASE}/advances/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trade, workerName, date, amount })
    });
  } catch (e) { console.error(e); }
}

// ══════════════════════════════
// MONTHLY
// ══════════════════════════════
async function changeMonth(delta){
  curMonth=new Date(curMonth.getFullYear(),curMonth.getMonth()+delta,1);
  await buildMonthly();
}

async function buildMonthly(){
  const y=curMonth.getFullYear(),m=curMonth.getMonth();
  document.getElementById('monthLabel').textContent=curMonth.toLocaleDateString('en-IN',{month:'long',year:'numeric'});

  const allDays=[];
  const d=new Date(y,m,1);
  while(d.getMonth()===m){allDays.push(new Date(d));d.setDate(d.getDate()+1);}

  const weeksMap={};
  allDays.forEach(day=>{
    const{mon}=weekRange(day);const key=fmt(mon);
    if(!weeksMap[key])weeksMap[key]={mon,days:[]};
    weeksMap[key].days.push(day);
  });

  console.log('=== MONTH BOUNDARY ANALYSIS ===');
  console.log('Month:', curMonth.toLocaleDateString('en-IN',{month:'long',year:'numeric'}));
  console.log('Total days in month:', allDays.length);
  console.log('All days:', allDays.map(d => fmt(d)));
  console.log('Weeks found:', Object.keys(weeksMap));
  
  Object.entries(weeksMap).forEach(([weekKey, weekData]) => {
    console.log(`Week ${weekKey}:`);
    console.log('- Monday:', fmt(weekData.mon));
    console.log('- Days:', weekData.days.map(d => fmt(d)));
    console.log('- Crosses month boundary?', weekData.days.some(d => d.getMonth() !== m));
  });
  console.log('=============================');

  const wContainer=document.getElementById('monthWeeks');
  wContainer.innerHTML='';
  let grandTotal=0;

  // Convert weeksMap to array and process sequentially
  const weeksArray = Object.values(weeksMap);
  for (const {mon, days} of weeksArray) {
    const sat=new Date(mon);sat.setDate(mon.getDate()+6);

    console.log('=== REPORTS UNIFIED CALCULATION ===');
    console.log('Week Range:', fmt(mon), 'to', fmt(sat));
    
    // Use SAME unified calculation as Dashboard (single source of truth)
    const summary = calculateWeeklySummary(mon);
    
    // Calculate weekly labor count
    let weeklyLaborCount = 0;
    if (window.allAttendances) {
      for(let i=0; i<7; i++){
        const d = new Date(mon);
        d.setDate(mon.getDate()+i);
        const ds = fmt(d);
        
        const dayAttendances = window.allAttendances.filter(a => a.date === ds);
        dayAttendances.forEach(m => {
          const full = Number(m.fullDay) || 0;
          const half = Number(m.halfDay) || 0;
          weeklyLaborCount += full + half;
        });
      }
    }
    
    console.log('Reports Weekly Summary:', summary, 'Labor Count:', weeklyLaborCount);
    console.log('====================================');
    
    grandTotal += summary.netAmount;

    const block=document.createElement('div');
    block.className='card';
    block.style.padding = '0';
    block.style.overflow = 'hidden';
    block.style.marginBottom = '32px';

    let tradeRows='';
    const tradeBreakdown = {};
    
    // Trade cards calculation - REMOVED
    
    // Week summary at top (Dashboard style)
    const summaryHeader = `
      <div style="background:linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%); padding:24px; border-bottom:2px solid var(--border);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="width:48px; height:48px; border-radius:12px; background:var(--primary); display:flex; align-items:center; justify-content:center; color:white;">
              <i data-lucide="calendar-week" style="width:24px;"></i>
            </div>
            <div>
              <div style="font-size:0.85rem; color:#64748b; font-weight:600;">Week of</div>
              <div style="font-weight:800; font-size:1.1rem; color:var(--text-main);">${fmtS(mon)} – ${fmtS(sat)}</div>
            </div>
          </div>
        </div>
        <div style="display:flex; gap:24px; align-items:center;">
          <div style="flex:1; background:white; padding:16px; border-radius:12px; border:1px solid #fef3c7;">
            <div style="font-size:0.75rem; color:#92400e; font-weight:700; text-transform:uppercase; margin-bottom:4px;">Labor Count</div>
            <div style="font-weight:800; font-size:1.25rem; color:#92400e;">${weeklyLaborCount}</div>
          </div>
          ${summary.totalAdvance > 0 ? `
          <div style="flex:1; background:white; padding:16px; border-radius:12px; border:1px solid #fecaca;">
            <div style="font-size:0.75rem; color:#dc2626; font-weight:700; text-transform:uppercase; margin-bottom:4px;">Advances</div>
            <div style="font-weight:800; font-size:1.25rem; color:#dc2626;">-${inr(summary.totalAdvance)}</div>
          </div>
          ` : ''}
        </div>
      </div>`;
    
    // Trade cards grid - REMOVED
    const tradeGrid = '';
    
    block.innerHTML=summaryHeader + tradeGrid;
    wContainer.appendChild(block);
  }

  // Month total summary using actual database format
  const mt=document.getElementById('monthTradeTotals');
  mt.innerHTML='';
  let gTotal=0;
  
  console.log('=== MONTHLY TOTALS CALCULATION ===');
  console.log('Current Month:', curMonth.toLocaleDateString('en-IN',{month:'long',year:'numeric'}));
  console.log('allAttendances count:', window.allAttendances ? window.allAttendances.length : 0);
  
  // Check if we have any data in this month
  let hasDataThisMonth = false;
  if (window.allAttendances) {
    const monthRecords = window.allAttendances.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate.getMonth() === curMonth.getMonth() && 
             recordDate.getFullYear() === curMonth.getFullYear();
    });
    hasDataThisMonth = monthRecords.length > 0;
    console.log('Records for this month:', monthRecords.length);
    
    // If no data for current month, use all available data
    if (!hasDataThisMonth && window.allAttendances.length > 0) {
      console.log('No data for current month, using all available data...');
    }
  }
  
  TRADES.forEach(t=>{
    let tc=0;
    
    // Use actual database records from window.allAttendances
    if (window.allAttendances) {
      const monthRecords = window.allAttendances.filter(record => {
        const recordDate = new Date(record.date);
        // If no data for current month, show all data regardless of month
        if (!hasDataThisMonth) {
          return record.workerType === t.id;
        }
        // Otherwise filter by current month
        return recordDate.getMonth() === curMonth.getMonth() && 
               recordDate.getFullYear() === curMonth.getFullYear() &&
               record.workerType === t.id;
      });
      
      monthRecords.forEach(record => {
        const fullAmount = (record.fullDay || 0) * (record.perDayWage || wages[t.id] || 0);
        const halfAmount = (record.halfDay || 0) * ((record.perDayWage || wages[t.id] || 0) / 2);
        const otAmount = (record.otHours || 0) * (record.otRate || OT_RATE || 0);
        tc += fullAmount + halfAmount + otAmount;
      });
    }
    
    if(tc === 0) {
      console.log(`Trade ${t.label}: No data`);
      return;
    }
    
    console.log(`Trade ${t.label}: Total = ${tc}`);
    gTotal += tc;
    
    mt.innerHTML+=`<div class="month-trade-row" style="display:flex; justify-content:space-between; align-items:center; padding:14px 0; border-bottom:1px solid #f1f5f9;">
      <div style="display:flex; align-items:center; gap:12px; font-weight:700; color:var(--text-main);"><span class="dot" style="width:10px; height:10px; border-radius:50%; background:${t.color}"></span>${t.label}</div>
      <span style="color:var(--primary); font-weight:800; font-size:1.1rem;">${inr(tc)}</span>
    </div>`;
  });
  
  // Show labor count pie chart
  createMonthEndCharts();
  
  // Create comprehensive analytics dashboard
  createAnalyticsDashboard();
}

// ── MONTH-END ANALYTICAL CHARTS (LABOR COUNT) ──
function createMonthEndCharts() {
  console.log('=== CREATING MONTH-END LABOR COUNT CHART ===');
  
  // Check if we have data for current month
  let hasDataThisMonth = false;
  if (window.allAttendances && window.allAttendances.length > 0) {
    const monthRecords = window.allAttendances.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate.getMonth() === curMonth.getMonth() && 
             recordDate.getFullYear() === curMonth.getFullYear();
    });
    hasDataThisMonth = monthRecords.length > 0;
    console.log('Current month records:', hasDataThisMonth ? monthRecords.length : 0);
  } else {
    console.log('No attendance data available');
  }
  
  // Prepare labor count data by trade
  const tradeData = [];
  const tradeLabels = [];
  const tradeColors = [];
  let totalLaborCount = 0;
  const tradeBreakdown = {};
  
  TRADES.forEach(t => {
    let laborCount = 0;
    
    if (window.allAttendances && window.allAttendances.length > 0) {
      const monthRecords = window.allAttendances.filter(record => {
        const recordDate = new Date(record.date);
        // If no data for current month, use all data
        if (!hasDataThisMonth) {
          console.log(`Using all data for trade ${t.label}, record date: ${record.date}`);
          return record.workerType === t.id;
        }
        // Otherwise filter by current month
        return recordDate.getMonth() === curMonth.getMonth() && 
               recordDate.getFullYear() === curMonth.getFullYear() &&
               record.workerType === t.id;
      });
      
      monthRecords.forEach(record => {
        const full = (record.fullDay || 0);
        const half = (record.halfDay || 0);
        laborCount += full + half;
      });
      
      console.log(`Trade ${t.label}: ${monthRecords.length} records, labor count: ${laborCount}`);
    }
    
    if (laborCount > 0) {
      tradeData.push(laborCount);
      tradeLabels.push(t.label);
      tradeColors.push(t.color);
      totalLaborCount += laborCount;
      tradeBreakdown[t.label] = { count: laborCount, color: t.color };
    }
  });
  
  console.log('Labor Count Data for Charts:', tradeData);
  console.log('Trade Labels:', tradeLabels);
  console.log('Total Labor Count:', totalLaborCount);
  
  // Update the trade totals display with labor count
  const mt = document.getElementById('monthTradeTotals');
  mt.innerHTML = '';
  
  if (tradeData.length === 0) {
    console.log('No trade data available for chart');
    mt.innerHTML = `<div style="text-align:center; padding:40px; color:var(--text-muted);">
      <div style="font-size:4rem; margin-bottom:16px; opacity:0.3;">📊</div>
      <h3 style="font-size:1.5rem; font-weight:600; margin-bottom:8px; color:var(--text-main);">No Data Available</h3>
      <p style="font-size:1rem; margin-bottom:24px;">No attendance data found for analysis.</p>
    </div>`;
    
    // Still create an empty chart to show the chart container
    const chartContainer = document.querySelector('.chart-container');
    if (chartContainer) {
      chartContainer.innerHTML = '<canvas id="laborPieChart"></canvas>';
    }
    return;
  }
  
  // Create labor count summary table
  Object.entries(tradeBreakdown).forEach(([label, data]) => {
    const percentage = ((data.count / totalLaborCount) * 100).toFixed(1);
    mt.innerHTML += `<div class="month-trade-row" style="display:flex; justify-content:space-between; align-items:center; padding:14px 0; border-bottom:1px solid #f1f5f9;">
      <div style="display:flex; align-items:center; gap:12px; font-weight:700; color:var(--text-main);">
        <span class="dot" style="width:10px; height:10px; border-radius:50%; background:${data.color}"></span>
        ${label}
      </div>
      <div style="display:flex; align-items:center; gap:16px;">
        <span style="color:var(--text-muted); font-size:0.9rem;">${percentage}%</span>
        <span style="color:var(--primary); font-weight:800; font-size:1.1rem;">${data.count} Labor</span>
      </div>
    </div>`;
  });
  
  // Prepare data for Chart.js
  const finalData = tradeData.map(v => Number(v) || 0);

  // Re-create the canvas element to clean state and ensure dimensions
  const chartContainer = document.querySelector('.chart-container');
  if (chartContainer) {
    chartContainer.innerHTML = '<canvas id="laborPieChart"></canvas>';
  } else {
    console.error('Chart container not found');
    return;
  }

  // Delay chart initialization slightly to ensure the .chart-container is fully visible 
  // and has actual dimensions before Chart.js calculates the canvas size.
  setTimeout(() => {
    const pieCtx = document.getElementById('laborPieChart');
    if (pieCtx) {
      console.log('Chart canvas found, Chart.js available:', typeof Chart !== 'undefined');
      if (typeof Chart !== 'undefined') {
        try {
          if (window.laborPieChart) {
            window.laborPieChart.destroy();
          }
          
          console.log('Creating chart with data:', {
            labels: tradeLabels,
            data: finalData,
            colors: tradeColors
          });
          
          window.laborPieChart = new Chart(pieCtx, {
            type: 'pie',
            data: {
              labels: tradeLabels,
              datasets: [{
                data: finalData,
                backgroundColor: tradeColors,
                borderWidth: 0,
                hoverOffset: 4
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { 
                  display: true, 
                  position: 'bottom',
                  labels: {
                    usePointStyle: true,
                    padding: 20,
                    font: { family: "'Inter', sans-serif", size: 13, weight: '500' }
                  }
                },
                tooltip: {
                  backgroundColor: 'rgba(15, 23, 42, 0.9)',
                  titleFont: { family: "'Inter', sans-serif", size: 14 },
                  bodyFont: { family: "'Inter', sans-serif", size: 14 },
                  padding: 12,
                  cornerRadius: 8,
                  displayColors: true
                }
              }
            }
          });
          console.log('Chart created successfully');
        } catch (err) {
          console.error('CHART_RENDER_ERROR:', err);
        }
      } else {
        console.error('Chart.js not available');
      }
    } else {
      console.error('Chart canvas not found');
    }
  }, 100);
  
  drawIcons();
}

// ══════════════════════════════
// EXPORT & SHARE
// ══════════════════════════════
function buildWeekText(){
  const{mon,sat}=weekRange(new Date());
  
  // Use centralized calculation for consistency
  const summary = calculateWeeklySummary(mon);
  const gross = summary.grossWages;
  const advT = summary.totalAdvances;
  const net = summary.netPayable;
  
  let totalShifts = 0;
  let lines=[
    `🏗️ *Sree Meenakshi Developers – Weekly Report*`,
    `📅 ${fmtS(mon)} to ${fmtS(sat)}`,``,
    `*Trade-wise Attendance:*`
  ];
  TRADES.forEach(t=>{
    let wp=0,wh=0,wot=0,wc=0;
    for(let i=0;i<7;i++){const d=new Date(mon);d.setDate(mon.getDate()+i);const a=attendance[fmt(d)]?.[t.id]||{p:0,h:0,ot:0};wp+=a.p;wh+=a.h;wot+=(a.ot||0);wc+=calculateDayTotal(t.id,fmt(d));}
    const shifts = wp + (wh * 0.5);
    if(shifts === 0 && !wc)return;
    totalShifts += shifts;
    lines.push(`  - ${t.label}: ${shifts} shifts (${wp}P, ${wh}H) ${wot?wot+'OT ':''} → ${inr(wc)}`);
  });
  lines.push(``);
  lines.push(`👥 Total Labor Count: *${totalShifts} shifts*`);
  lines.push(``);
  lines.push(`💰 Gross: *${inr(gross)}*`);
  if(advT>0)lines.push(`💸 Advances: *−${inr(advT)}*`);
  lines.push(`✅ *Net Payable: ${inr(net)}*`);
  return lines.join('\n');
}

function shareWhatsApp(){window.open('https://wa.me/?text='+encodeURIComponent(buildWeekText()),'_blank');}

function shareMonthWhatsApp(){
  // Load jsPDF library first
  const script = document.createElement('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  document.head.appendChild(script);
  
  script.onload = function() {
    const { jsPDF } = window.jspdf;
    
    // Create PDF
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      putOnlyUsedFonts: true,
      floatPrecision: 16
    });
    
    const y = curMonth.getFullYear(), mo = curMonth.getMonth();
    const allDays = [];
    const d = new Date(y, mo, 1);
    while (d.getMonth() === mo) {
      allDays.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    const name = curMonth.toLocaleDateString('en-IN', {month: 'long', year: 'numeric'});
    
    // PDF Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('Sree Meenakshi Developers', 105, 15, { align: 'center' });
    
    doc.setFontSize(14);
    doc.text(name + ' - Attendance Report', 105, 25, { align: 'center' });
    
    doc.setDrawColor(200, 200, 200);
    doc.line(20, 30, 190, 30);
    
    // Calculate and add trade data
    let grand = 0;
    let totalMonthlyShifts = 0;
    let yPos = 40;
    const whatsappLines = ['🏗️ *Sree Meenakshi Developers - ' + name + '*', '', '📊 *Monthly Summary:*', ''];
    
    TRADES.forEach(t => {
      let tc = 0, td = 0;
      allDays.forEach(dd => {
        const a = attendance[fmt(dd)]?.[t.id] || {p: 0, h: 0, ot: 0};
        td += a.p + a.h * 0.5;
        tc += calculateDayTotal(t.id, fmt(dd));
      });
      if (!tc && td === 0) return;
      grand += tc;
      totalMonthlyShifts += td;
      
      // Add to PDF
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text(`${t.label}: ${td} shifts - Rs. ${tc}`, 25, yPos);
      yPos += 7;
      
      // Add to WhatsApp message
      whatsappLines.push(`• ${t.label}: ${td} shifts → Rs. ${tc}`);
    });
    
    // Grand Total
    yPos += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(`Total Labor Shifts: ${totalMonthlyShifts}`, 25, yPos);
    yPos += 6;
    doc.text(`Grand Total: Rs. ${grand}`, 25, yPos);
    
    // Footer
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text('Generated on ' + new Date().toLocaleString(), 105, 285, { align: 'center' });
    doc.text('Sree Meenakshi Developers - Attendance Management System', 105, 290, { align: 'center' });
    
    // Add grand total to WhatsApp message
    whatsappLines.push('');
    whatsappLines.push(`👥 *Total Labor Count: ${totalMonthlyShifts} shifts*`);
    whatsappLines.push(`💰 *Total: Rs. ${grand}*`);
    whatsappLines.push('');
    whatsappLines.push('📄 PDF Report Attached');
    
    // Generate PDF blob
    const pdfBlob = doc.output('blob');
    const pdfUrl = URL.createObjectURL(pdfBlob);
    
    // Create download link
    const downloadLink = document.createElement('a');
    downloadLink.href = pdfUrl;
    downloadLink.download = 'monthly-report-' + name.replace(/\s+/g, '-') + '.pdf';
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    
    // Open WhatsApp with the message
    const whatsappText = encodeURIComponent(whatsappLines.join('\n'));
    window.open('https://wa.me/?text=' + whatsappText, '_blank');
    
    showToast('PDF downloaded and WhatsApp opened. Attach the PDF to share.');
  };
}

function exportExcel() {
  const { mon } = weekRange(new Date());
  const data = [];

  TRADES.forEach(t => {
    for (let i = 0; i < 7; i++) {
        const d = new Date(mon);
        d.setDate(mon.getDate() + i);
        const ds = fmt(d);
        const a = attendance[ds]?.[t.id] || { p: 0, h: 0, ot: 0, perDayWage: wages[t.id] || 0, otRate: OT_RATE || 0 };
        
        const otVal = typeof a.ot === 'number' ? a.ot : 0;
        
        if (a.p === 0 && a.h === 0 && otVal === 0) continue;
        
        const totalW = a.p + a.h;
        const totalC = calculateDayTotal(t.id, ds);
        
        data.push({
            "Date": ds,
            "Trade": t.label,
            "Full Shift": a.p,
            "Half Shift": a.h,
            "Overtime": otVal,
            "Day Rate": a.perDayWage || wages[t.id] || 0,
            "OT Rate": a.otRate || OT_RATE || 0,
            "Total Workers": totalW,
            "Total Wage": totalC
        });
    }
  });

  if (data.length === 0) {
      data.push({ "Date": "No Data", "Trade": "-", "Full Shift": 0, "Half Shift": 0, "Overtime": 0, "Day Rate": 0, "OT Rate": 0, "Total Workers": 0, "Total Wage": 0 });
  }

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Weekly Report");

  XLSX.writeFile(workbook, `Weekly_Report_${fmt(new Date())}.xlsx`);
  showToast('Excel exported successfully');
}

function exportMonthExcel(){
  const y = curMonth.getFullYear();
  const mo = curMonth.getMonth();
  const allDays = [];
  const d = new Date(y, mo, 1);
  
  while (d.getMonth() === mo) {
    allDays.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  
  const monthName = curMonth.toLocaleDateString('en-IN', {month: 'long', year: 'numeric'});
  const shortMonth = curMonth.toLocaleDateString('en-IN', {month: 'short', year: 'numeric'});
  
  // Create workbook
  const wb = XLSX.utils.book_new();
  
  // Sheet 1: Attendance Summary
  const summaryData = [];
  summaryData.push(['SREE MEENAKSHI DEVELOPERS']);
  summaryData.push(['MONTHLY ATTENDANCE REPORT']);
  summaryData.push(['Month: ' + monthName]);
  summaryData.push([]);
  
  // Header with dates
  const headerRow = ['Trade'];
  allDays.forEach(day => {
    headerRow.push(fmt(day));
  });
  headerRow.push('Total Days', 'Total Pay (Rs.)');
  summaryData.push(headerRow);
  
  // Data rows
  let grandTotal = 0;
  let grandTotalDays = 0;
  TRADES.forEach(t => {
    let totalDays = 0;
    let totalPay = 0;
    const row = [t.label];
    
    allDays.forEach(day => {
      const ds = fmt(day);
      let dayCount = 0;
      let dayPay = 0;
      
      // Check window.allAttendances for actual data
      if (window.allAttendances) {
        window.allAttendances.forEach(record => {
          if (record.date === ds && record.workerType === t.id) {
            const fullCount = record.fullDay || 0;
            const halfCount = (record.halfDay || 0) * 0.5;
            dayCount += fullCount + halfCount;
            
            const fullPay = (record.fullDay || 0) * (record.perDayWage || wages[t.id] || 0);
            const halfPay = (record.halfDay || 0) * ((record.perDayWage || wages[t.id] || 0) / 2);
            const otPay = (record.otHours || 0) * (record.otRate || OT_RATE || 0);
            dayPay += fullPay + halfPay + otPay;
          }
        });
      }
      
      row.push(dayCount > 0 ? dayCount : '');
      totalDays += dayCount;
      totalPay += dayPay;
    });
    
    row.push(totalDays, totalPay);
    
    if (totalPay > 0 || totalDays > 0) {
      summaryData.push(row);
      grandTotal += totalPay;
      grandTotalDays += totalDays;
    }
  });
  
  summaryData.push([]);
  const grandTotalRow = ['GRAND TOTAL'];
  allDays.forEach(() => grandTotalRow.push(''));
  grandTotalRow.push(grandTotalDays, grandTotal);
  summaryData.push(grandTotalRow);
  summaryData.push([]);
  summaryData.push(['CASH ADVANCES']);
  summaryData.push(['Date', 'Worker Name', 'Trade', 'Amount (Rs.)']);
  
  let totalAdvances = 0;
  if (window.allAdvances || advances) {
    const allAdv = window.allAdvances || advances || [];
    allAdv.forEach(adv => {
      const advDate = new Date(adv.date);
      if (advDate.getMonth() === mo && advDate.getFullYear() === y) {
        summaryData.push([adv.date, adv.workerName || '', adv.trade || '', adv.amount]);
        totalAdvances += adv.amount;
      }
    });
  }
  
  if (totalAdvances === 0) {
    summaryData.push(['No advances recorded', '', '', '']);
  }
  
  summaryData.push([]);
  summaryData.push(['TOTAL ADVANCES', '', '', totalAdvances]);
  summaryData.push(['NET PAYABLE', '', '', grandTotal - totalAdvances]);
  summaryData.push([]);
  summaryData.push(['Report Generated: ' + new Date().toLocaleString()]);
  
  // Create worksheet
  const ws = XLSX.utils.aoa_to_sheet(summaryData);
  
  // Set column widths
  const colWidths = [
    {wch: 20}, // Trade column
    ...allDays.map(() => ({wch: 12})), // Date columns
    {wch: 12}, // Total Days
    {wch: 15}  // Total Pay
  ];
  ws['!cols'] = colWidths;
  
  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, 'Monthly Report');
  
  // Save file
  XLSX.writeFile(wb, 'SMD_Monthly_Report_' + shortMonth.replace(/\s+/g, '_') + '.xlsx');
  
  showToast('Monthly Excel report downloaded successfully');
}

function exportPDF(){
  // Load jsPDF library
  const script = document.createElement('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  document.head.appendChild(script);
  
  script.onload = function() {
    const { jsPDF } = window.jspdf;
    
    // Create PDF with UTF-8 support
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      putOnlyUsedFonts: true,
      floatPrecision: 16
    });
    
    // Get current week data
    const d = new Date();
    d.setDate(d.getDate() + (dashWeekOffset * 7));
    const {mon, sat} = weekRange(d);
    const startDate = fmt(mon);
    const endDate = fmt(sat);
    
    // Calculate weekly summary
    const summary = calculateWeeklySummary(mon);
    
    // PDF Content - Use simple ASCII text only
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('Sree Meenakshi Developers', 105, 15, { align: 'center' });
    
    doc.setFontSize(14);
    doc.text('Weekly Attendance Report', 105, 25, { align: 'center' });
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text('Week: ' + startDate + ' to ' + endDate, 105, 32, { align: 'center' });
    
    // Draw line
    doc.setDrawColor(200, 200, 200);
    doc.line(20, 38, 190, 38);
    
    // Summary Section
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Attendance & Financial Summary', 20, 48);

    let totalLaborShifts = 0;
    if (window.allAttendances) {
      window.allAttendances.forEach(record => {
        const recordDate = new Date(record.date);
        const weekStart = new Date(mon);
        const weekEnd = new Date(sat);
        if (recordDate >= weekStart && recordDate <= weekEnd) {
          totalLaborShifts += (record.fullDay || 0) + (record.halfDay || 0)*0.5;
        }
      });
    }
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    let y = 56;
    doc.text('Total Labor Shifts: ' + totalLaborShifts, 25, y);
    y += 6;
    doc.text('Gross Wages: Rs. ' + summary.totalWages, 25, y);
    y += 6;
    doc.text('Cash Advances: Rs. ' + summary.totalAdvance, 25, y);
    y += 6;
    doc.text('Net Payable: Rs. ' + summary.netAmount, 25, y);
    
    // Trade-wise Analysis
    y += 12;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Trade-wise Analysis', 20, y);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    y += 8;
    
    // Calculate trade totals using actual database format
    const tradeTotals = {};
    if (window.allAttendances) {
      window.allAttendances.forEach(record => {
        const recordDate = new Date(record.date);
        const weekStart = new Date(mon);
        const weekEnd = new Date(sat);
        
        if (recordDate >= weekStart && recordDate <= weekEnd) {
          if (!tradeTotals[record.workerType]) {
            tradeTotals[record.workerType] = { amount: 0, shifts: 0 };
          }
          const fullAmt = (record.fullDay || 0) * (record.perDayWage || 0);
          const halfAmt = (record.halfDay || 0) * ((record.perDayWage || 0) / 2);
          const otAmt = (record.otHours || 0) * (record.otRate || 0);
          tradeTotals[record.workerType].amount += fullAmt + halfAmt + otAmt;
          tradeTotals[record.workerType].shifts += (record.fullDay || 0) + ((record.halfDay || 0)*0.5);
        }
      });
    }
    
    Object.entries(tradeTotals).forEach(([tradeId, data]) => {
      const trade = TRADES.find(t => t.id === tradeId);
      if (trade && (data.amount > 0 || data.shifts > 0)) {
        const percentage = summary.totalWages > 0 ? ((data.amount / summary.totalWages) * 100).toFixed(1) : '0.0';
        doc.text(`${trade.label}: ${data.shifts} shifts - Rs. ${data.amount} (${percentage}%)`, 25, y);
        y += 6;
      }
    });
    
    // Daily Breakdown
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Daily Breakdown', 20, y);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    y += 8;
    
    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(mon);
      currentDate.setDate(mon.getDate() + i);
      const dateStr = fmt(currentDate);
      
      let dayTotal = 0;
      if (window.allAttendances) {
        window.allAttendances.forEach(record => {
          if (record.date === dateStr) {
            const fullAmt = (record.fullDay || 0) * (record.perDayWage || 0);
            const halfAmt = (record.halfDay || 0) * ((record.perDayWage || 0) / 2);
            const otAmt = (record.otHours || 0) * (record.otRate || 0);
            dayTotal += fullAmt + halfAmt + otAmt;
          }
        });
      }
      
      if (dayTotal > 0) {
        doc.text(dateStr + ': Rs. ' + dayTotal, 25, y);
        y += 6;
      }
    }
    
    // Footer
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text('Generated on ' + new Date().toLocaleString(), 105, 280, { align: 'center' });
    doc.text('Sree Meenakshi Developers - Attendance Management System', 105, 285, { align: 'center' });
    
    // Save PDF
    doc.save('weekly-report-' + startDate + '.pdf');
    showToast('PDF exported successfully');
  };
}

// ── FETCH DATA (PERSISTENCE) ──

async function fetchAttendance(ds) {
  try {
    const url = curProjectId 
      ? `${API_BASE}/attendance?date=${ds}&projectId=${curProjectId}` 
      : `${API_BASE}/attendance?date=${ds}`;
    const res = await fetch(url);
    const json = await res.json();
    console.log(`Fetched attendance for ${ds}:`, json);

    // Reset that date to defaults first
    if (!attendance[ds]) attendance[ds] = {};
    TRADES.forEach(t => {
      attendance[ds][t.id] = { p: 0, h: 0, description: '', saved: false, _id: null, perDayWage: wages[t.id] };
    });

    // API returns { success: true, data: [...] }
    const records = json.data || (Array.isArray(json) ? json : []);
    records.forEach(item => {
      if (attendance[ds][item.workerType] !== undefined) {
        attendance[ds][item.workerType] = {
          p: item.fullDay || 0,
          h: item.halfDay || 0,
          description: item.description || '',
          perDayWage: item.perDayWage || wages[item.workerType],
          _id: item._id,
          saved: true
        };
      }
    });
    buildMarkPage(); // Refresh UI after fetch
  } catch (e) {
    console.error("Error fetching attendance:", e);
  }
}

async function fetchAdvances() {
  try {
    const res = await fetch(`${API_BASE}/advances`);
    const data = await res.json();
    console.log("Fetched advances:", data);
    
    if (Array && Array.isArray(data)) {
      advances = data.map(a => ({
        ...a,
        id: a.id || a._id,
        workerName: a.workerName || a.note || ''
      }));
    }
  } catch (e) {
    console.error("Error fetching advances:", e);
  }
}

// ══════════════════════════════
// PROJECT MANAGEMENT
// ══════════════════════════════
function openProjectModal() {
  document.getElementById('projName').value = '';
  document.getElementById('projType').value = 'Residential';
  document.getElementById('projArea').value = '';
  document.getElementById('projStartDate').value = fmt(new Date());
  document.getElementById('projectModal').style.display = 'flex';
}

function closeProjectModal(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('projectModal').style.display = 'none';
}

async function saveNewProject() {
  const name = document.getElementById('projName').value.trim();
  const type = document.getElementById('projType').value;
  const area = parseFloat(document.getElementById('projArea').value);
  const startDate = document.getElementById('projStartDate').value;

  if (!name || !area || !startDate) {
    showToast('All fields are required', 'error');
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, type, area, startDate })
    });
    const data = await res.json();
    if (res.ok) {
      showToast('Project Created successfully');
      closeProjectModal();
      fetchProjects();
    } else {
      showToast(data.error || 'Failed to create project', 'error');
    }
  } catch (e) {
    console.error(e);
    showToast('Server error', 'error');
  }
}

async function fetchProjects() {
  try {
    const res = await fetch(`${API_BASE}/projects`);
    const data = await res.json();
    if (res.ok) {
      projects = data.data;
      renderProjects();
    }
  } catch (e) { console.error(e); }
}

function renderProjects() {
  const grid = document.getElementById('projectsGrid');
  if (!projects || !projects.length) {
    grid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1; padding: 60px;"><i data-lucide="building" style="width:64px; height:64px; opacity:0.3; margin-bottom:16px;"></i><p>No projects added yet.</p></div>';
    drawIcons();
    return;
  }

  grid.innerHTML = projects.map(p => {
    return `
      <div class="card" style="padding:24px; position:relative; overflow:hidden; background:white; border:1px solid var(--border); border-radius:16px; box-shadow:var(--shadow);">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:16px;">
          <div>
            <h3 style="font-size:1.25rem; font-weight:800; color:var(--text-main);">${p.name}</h3>
            <span style="font-size:0.8rem; background:var(--primary)15; color:var(--primary); padding:2px 8px; border-radius:4px; font-weight:700;">${p.type}</span>
          </div>
          <div style="text-align:right;">
             <div style="font-size:0.85rem; color:var(--text-muted); font-weight:600;">${p.area} sqft</div>
             <div style="font-size:0.75rem; color:var(--text-muted);">${new Date(p.startDate).toLocaleDateString('en-IN')}</div>
          </div>
        </div>

        <div style="background:#f8fafc; border-radius:12px; padding:16px; margin-bottom:20px;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:0.85rem;">
            <div onclick="openCostModal('${p._id}', 'civil')" style="cursor:pointer; padding:8px; border-radius:8px; transition:background 0.2s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='transparent'">
              <div style="color:var(--text-muted); font-size:0.75rem; text-transform:uppercase; letter-spacing:0.5px; font-weight:600;">Civil</div>
              <div style="font-weight:700; color:var(--text-main);">${p.costs?.civil > 0 ? inr(p.costs.civil) : '<span style="color:#94a3b8; font-weight:500;">Not set</span>'}</div>
            </div>
            <div onclick="openCostModal('${p._id}', 'electrical')" style="cursor:pointer; padding:8px; border-radius:8px; transition:background 0.2s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='transparent'">
              <div style="color:var(--text-muted); font-size:0.75rem; text-transform:uppercase; letter-spacing:0.5px; font-weight:600;">Electrical</div>
              <div style="font-weight:700; color:var(--text-main);">${p.costs?.electrical > 0 ? inr(p.costs.electrical) : '<span style="color:#94a3b8; font-weight:500;">Not set</span>'}</div>
            </div>
            <div onclick="openCostModal('${p._id}', 'plumbing')" style="cursor:pointer; padding:8px; border-radius:8px; transition:background 0.2s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='transparent'">
              <div style="color:var(--text-muted); font-size:0.75rem; text-transform:uppercase; letter-spacing:0.5px; font-weight:600;">Plumbing</div>
              <div style="font-weight:700; color:var(--text-main);">${p.costs?.plumbing > 0 ? inr(p.costs.plumbing) : '<span style="color:#94a3b8; font-weight:500;">Not set</span>'}</div>
            </div>
            <div onclick="openCostModal('${p._id}', 'painting')" style="cursor:pointer; padding:8px; border-radius:8px; transition:background 0.2s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='transparent'">
              <div style="color:var(--text-muted); font-size:0.75rem; text-transform:uppercase; letter-spacing:0.5px; font-weight:600;">Painting</div>
              <div style="font-weight:700; color:var(--text-main);">${p.costs?.painting > 0 ? inr(p.costs.painting) : '<span style="color:#94a3b8; font-weight:500;">Not set</span>'}</div>
            </div>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--border); padding-top:16px;">
          <div style="font-size:0.875rem; font-weight:600; color:var(--text-muted);">Total Contract</div>
          <div style="font-size:1.15rem; font-weight:800; color:var(--primary);">${inr(p.total || 0)}</div>
        </div>
        
        <button class="btn-icon" style="position:absolute; bottom:16px; left:16px; background:transparent; opacity:0.3; border:none; cursor:pointer;" onclick="deleteProject('${p._id}')"><i data-lucide="trash-2" style="width:14px; color:#ef4444;"></i></button>
      </div>
    `;
  }).join('');
  drawIcons();
}

function openCostModal(projId, focusField) {
  const p = projects.find(x => x._id === projId);
  if (!p) return;

  document.getElementById('costProjId').value = projId;
  document.getElementById('costCivil').value = p.costs?.civil || '';
  document.getElementById('costElectrical').value = p.costs?.electrical || '';
  document.getElementById('costPlumbing').value = p.costs?.plumbing || '';
  document.getElementById('costPainting').value = p.costs?.painting || '';
  
  document.getElementById('costModalTitle').innerHTML = `<i data-lucide="edit-3"></i> Updated Costs: ${p.name}`;
  document.getElementById('costModal').style.display = 'flex';
  drawIcons();
}

function closeCostModal(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('costModal').style.display = 'none';
}

async function saveProjectCosts() {
  const id = document.getElementById('costProjId').value;
  const costs = {
    civil: parseFloat(document.getElementById('costCivil').value) || 0,
    electrical: parseFloat(document.getElementById('costElectrical').value) || 0,
    plumbing: parseFloat(document.getElementById('costPlumbing').value) || 0,
    painting: parseFloat(document.getElementById('costPainting').value) || 0
  };

  try {
    const res = await fetch(`${API_BASE}/projects/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ costs })
    });
    if (res.ok) {
      showToast('Cost Updated successfully');
      closeCostModal();
      fetchProjects();
    }
  } catch (e) { console.error(e); }
}

async function deleteProject(id) {
  if (!confirm('Are you sure you want to delete this project?')) return;
  try {
    const res = await fetch(`${API_BASE}/projects/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Project deleted');
      fetchProjects();
    }
  } catch (e) { console.error(e); }
}

// Track all attendances globally to support summing overlapping project datas
window.allAttendances = [];

async function initApp() {
  try {
    // Load ALL persisted data from server in one call
    const res = await fetch(`${API_BASE}/data`);
    const data = await res.json();
    
    // Store the raw array spanning all projects explicitly
    if (data.allAttendances) {
      window.allAttendances = data.allAttendances;
    }
    
    // Restore wages
    if (data.wages) Object.assign(wages, data.wages);
    
    // Restore ALL attendance records from DB into local state
    if (data.attendance) {
      Object.entries(data.attendance).forEach(([ds, tradeMap]) => {
        if (!attendance[ds]) attendance[ds] = {};
        Object.entries(tradeMap).forEach(([tid, record]) => {
          attendance[ds][tid] = {
            p: record.p || 0,
            h: record.h || 0,
            ot: record.ot || 0,
            perDayWage: record.perDayWage || wages[tid],
            otRate: record.otRate || OT_RATE,
            proofImage: record.proofImage || null,
            description: record.description || "",
            _id: record._id,
            saved: true
          };
        });
      });
    }

    // Restore advances
    if (data.advances) {
      advances = data.advances.map(a => ({
        ...a,
        id: a.id || a._id,
        workerName: a.workerName || a.note || ''
      }));
    }

    console.log('✅ App initialized with DB data:', { attendance, advances, wages });
  } catch (e) {
    console.warn('Could not load data from server:', e);
  }

  document.getElementById('todayLabel').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  
  // Set today's date and refresh mark page (will use already-loaded attendance)
  const todayStr = fmt(new Date());
  document.getElementById('datePicker').value = todayStr;
  const pill = document.getElementById('dayPill');
  pill.textContent = dayN(curDate).substring(0, 3).toUpperCase();
  pill.className = 'day-pill';
  buildMarkPage();
  buildPeopleOverview();

  // Always load fresh attendance data before building the dashboard
  // to ensure it matches what the reports page shows
  await refreshAllAttendances();
  buildDashboard();
}

initApp();

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.getElementById('editModal').style.display = 'none';
  }
});

document.addEventListener("DOMContentLoaded", () => {
    drawIcons();
});

// ── COMPREHENSIVE ANALYTICS DASHBOARD ──
function createAnalyticsDashboard() {
  console.log('=== CREATING ANALYTICS DASHBOARD ===');
  
  // Calculate comprehensive metrics
  const analyticsData = calculateAnalyticsMetrics();
  
  // Populate KPI cards
  populateKPIs(analyticsData);
  
  // Create financial charts
  createFinancialCharts(analyticsData);
  
  // Create productivity charts
  createProductivityCharts(analyticsData);
  
  // Populate comparative analysis
  populateComparativeAnalysis(analyticsData);
  
  drawIcons();
}

function calculateAnalyticsMetrics() {
  const y = curMonth.getFullYear();
  const m = curMonth.getMonth();
  
  // Get month records
  const monthRecords = window.allAttendances ? window.allAttendances.filter(record => {
    const recordDate = new Date(record.date);
    return recordDate.getMonth() === m && recordDate.getFullYear() === y;
  }) : [];
  
  // If no current month data, use all data
  const dataToUse = monthRecords.length > 0 ? monthRecords : (window.allAttendances || []);
  
  // Calculate metrics
  const metrics = {
    totalWorkers: 0,
    totalWages: 0,
    totalAdvances: 0,
    totalDays: 0,
    averageWagePerWorker: 0,
    peakWorkDay: { date: '', workers: 0 },
    tradePerformance: [],
    weeklyData: [],
    efficiency: {
      fullDayPercentage: 0,
      halfDayPercentage: 0,
      overtimeHours: 0
    }
  };
  
  // Calculate basic metrics
  dataToUse.forEach(record => {
    const full = Number(record.fullDay) || 0;
    const half = Number(record.halfDay) || 0;
    const ot = Number(record.otHours) || 0;
    const wage = Number(record.perDayWage) || 0;
    
    metrics.totalWorkers += full + half;
    metrics.totalWages += (full * wage) + (half * (wage / 2)) + (ot * (record.otRate || OT_RATE));
    metrics.totalDays += full + (half * 0.5);
    metrics.efficiency.overtimeHours += ot;
  });
  
  // Calculate trade performance
  TRADES.forEach(trade => {
    const tradeRecords = dataToUse.filter(r => r.workerType === trade.id);
    let tradeWorkers = 0;
    let tradeWages = 0;
    
    tradeRecords.forEach(record => {
      const full = Number(record.fullDay) || 0;
      const half = Number(record.halfDay) || 0;
      const wage = Number(record.perDayWage) || 0;
      
      tradeWorkers += full + half;
      tradeWages += (full * wage) + (half * (wage / 2));
    });
    
    if (tradeWorkers > 0) {
      metrics.tradePerformance.push({
        trade: trade.label,
        workers: tradeWorkers,
        wages: tradeWages,
        color: trade.color,
        efficiency: tradeWages / tradeWorkers
      });
    }
  });
  
  // Calculate weekly data
  const weeksMap = {};
  dataToUse.forEach(record => {
    const date = new Date(record.date);
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - date.getDay());
    const weekKey = fmt(weekStart);
    
    if (!weeksMap[weekKey]) {
      weeksMap[weekKey] = { week: weekKey, workers: 0, wages: 0 };
    }
    
    const full = Number(record.fullDay) || 0;
    const half = Number(record.halfDay) || 0;
    const wage = Number(record.perDayWage) || 0;
    
    weeksMap[weekKey].workers += full + half;
    weeksMap[weekKey].wages += (full * wage) + (half * (wage / 2));
  });
  
  metrics.weeklyData = Object.values(weeksMap).sort((a, b) => a.week.localeCompare(b.week));
  
  // Calculate efficiency percentages
  const totalShifts = metrics.totalWorkers;
  if (totalShifts > 0) {
    const fullShifts = dataToUse.reduce((sum, r) => sum + (Number(r.fullDay) || 0), 0);
    const halfShifts = dataToUse.reduce((sum, r) => sum + (Number(r.halfDay) || 0), 0);
    
    metrics.efficiency.fullDayPercentage = (fullShifts / totalShifts) * 100;
    metrics.efficiency.halfDayPercentage = (halfShifts / totalShifts) * 100;
  }
  
  // Calculate averages
  if (metrics.totalWorkers > 0) {
    metrics.averageWagePerWorker = metrics.totalWages / metrics.totalWorkers;
  }
  
  // Get advances total
  if (window.allAttendances) {
    const advanceRecords = window.allAttendances.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate.getMonth() === m && recordDate.getFullYear() === y;
    });
    
    // This would need to be calculated from advances data
    metrics.totalAdvances = 0; // Placeholder
  }
  
  console.log('Analytics Metrics Calculated:', metrics);
  return metrics;
}

function populateKPIs(metrics) {
  const kpiContainer = document.getElementById('kpiCards');
  if (!kpiContainer) return;
  
  const kpis = [
    {
      title: 'Total Workers',
      value: metrics.totalWorkers.toString(),
      icon: 'users',
      color: '#3b82f6',
      subtitle: 'Worker shifts'
    },
    {
      title: 'Total Wages',
      value: inr(metrics.totalWages),
      icon: 'dollar-sign',
      color: '#22c55e',
      subtitle: 'Monthly payout'
    },
    {
      title: 'Avg Wage/Worker',
      value: inr(metrics.averageWagePerWorker),
      icon: 'trending-up',
      color: '#f59e0b',
      subtitle: 'Per worker average'
    },
    {
      title: 'Work Days',
      value: metrics.totalDays.toFixed(1),
      icon: 'calendar',
      color: '#8b5cf6',
      subtitle: 'Total work days'
    },
    {
      title: 'Full Day %',
      value: metrics.efficiency.fullDayPercentage.toFixed(1) + '%',
      icon: 'activity',
      color: '#10b981',
      subtitle: 'Efficiency rate'
    },
    {
      title: 'OT Hours',
      value: metrics.efficiency.overtimeHours.toString(),
      icon: 'clock',
      color: '#ef4444',
      subtitle: 'Overtime hours'
    }
  ];
  
  kpiContainer.innerHTML = kpis.map(kpi => `
    <div style="background:linear-gradient(135deg, ${kpi.color}15 0%, ${kpi.color}05 100%); border:1px solid ${kpi.color}30; padding:20px; border-radius:12px; text-align:center;">
      <div style="width:40px; height:40px; border-radius:50%; background:${kpi.color}; display:flex; align-items:center; justify-content:center; margin:0 auto 12px;">
        <i data-lucide="${kpi.icon}" style="width:20px; height:20px; color:white;"></i>
      </div>
      <div style="font-size:1.5rem; font-weight:800; color:${kpi.color}; margin-bottom:4px;">${kpi.value}</div>
      <div style="font-size:0.85rem; color:var(--text-muted); font-weight:600;">${kpi.title}</div>
      <div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">${kpi.subtitle}</div>
    </div>
  `).join('');
}

function createFinancialCharts(metrics) {
  // Cost Breakdown Chart
  const costCtx = document.getElementById('costBreakdownChart');
  if (costCtx && metrics.tradePerformance.length > 0) {
    new Chart(costCtx, {
      type: 'doughnut',
      data: {
        labels: metrics.tradePerformance.map(t => t.trade),
        datasets: [{
          data: metrics.tradePerformance.map(t => t.wages),
          backgroundColor: metrics.tradePerformance.map(t => t.color),
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { padding: 15, font: { size: 11 } }
          }
        }
      }
    });
  }
  
  // Weekly Trend Chart
  const trendCtx = document.getElementById('weeklyTrendChart');
  if (trendCtx && metrics.weeklyData.length > 0) {
    new Chart(trendCtx, {
      type: 'line',
      data: {
        labels: metrics.weeklyData.map(w => {
          const date = new Date(w.week);
          return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
        }),
        datasets: [{
          label: 'Weekly Wages',
          data: metrics.weeklyData.map(w => w.wages),
          borderColor: '#3b82f6',
          backgroundColor: '#3b82f620',
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) {
                return '₹' + value.toLocaleString('en-IN');
              }
            }
          }
        }
      }
    });
  }
}

function createProductivityCharts(metrics) {
  // Productivity Chart
  const prodCtx = document.getElementById('productivityChart');
  if (prodCtx && metrics.tradePerformance.length > 0) {
    new Chart(prodCtx, {
      type: 'bar',
      data: {
        labels: metrics.tradePerformance.map(t => t.trade),
        datasets: [{
          label: 'Worker Count',
          data: metrics.tradePerformance.map(t => t.workers),
          backgroundColor: metrics.tradePerformance.map(t => t.color)
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }
  
  // Efficiency Chart
  const effCtx = document.getElementById('efficiencyChart');
  if (effCtx) {
    new Chart(effCtx, {
      type: 'radar',
      data: {
        labels: ['Full Day %', 'Half Day %', 'OT Utilization', 'Worker Efficiency', 'Cost Efficiency'],
        datasets: [{
          label: 'Current Month',
          data: [
            metrics.efficiency.fullDayPercentage,
            metrics.efficiency.halfDayPercentage,
            Math.min((metrics.efficiency.overtimeHours / metrics.totalWorkers) * 100, 100),
            Math.min((metrics.totalWages / metrics.totalWorkers) / 100, 100),
            Math.min((metrics.totalWages / metrics.totalDays) / 1000, 100)
          ],
          borderColor: '#8b5cf6',
          backgroundColor: '#8b5cf630',
          pointBackgroundColor: '#8b5cf6'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            beginAtZero: true,
            max: 100
          }
        }
      }
    });
  }
}

function populateComparativeAnalysis(metrics) {
  const container = document.getElementById('comparativeMetrics');
  if (!container) return;
  
  const comparisons = [
    {
      title: 'Top Performing Trade',
      value: metrics.tradePerformance.length > 0 ? 
        metrics.tradePerformance.reduce((max, t) => t.wages > max.wages ? t : max).trade : 'N/A',
      icon: 'trophy',
      color: '#f59e0b'
    },
    {
      title: 'Most Efficient Trade',
      value: metrics.tradePerformance.length > 0 ? 
        metrics.tradePerformance.reduce((max, t) => t.efficiency > max.efficiency ? t : max).trade : 'N/A',
      icon: 'zap',
      color: '#10b981'
    },
    {
      title: 'Peak Week',
      value: metrics.weeklyData.length > 0 ? 
        metrics.weeklyData.reduce((max, w) => w.wages > max.wages ? w : max).week : 'N/A',
      icon: 'trending-up',
      color: '#3b82f6'
    },
    {
      title: 'Total Shift Types',
      value: `${metrics.efficiency.fullDayPercentage.toFixed(0)}% Full / ${metrics.efficiency.halfDayPercentage.toFixed(0)}% Half`,
      icon: 'pie-chart',
      color: '#8b5cf6'
    }
  ];
  
  container.innerHTML = comparisons.map(comp => `
    <div style="background:#f8fafc; border:1px solid #e2e8f0; padding:20px; border-radius:12px;">
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
        <div style="width:32px; height:32px; border-radius:50%; background:${comp.color}; display:flex; align-items:center; justify-content:center;">
          <i data-lucide="${comp.icon}" style="width:16px; height:16px; color:white;"></i>
        </div>
        <div style="font-weight:600; color:var(--text-main);">${comp.title}</div>
      </div>
      <div style="font-size:1.1rem; font-weight:700; color:${comp.color};">${comp.value}</div>
    </div>
  `).join('');
}
