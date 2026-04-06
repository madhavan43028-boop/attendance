require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db-local");
const localDB = require("./local-db");

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Disable HTTP caching for all API responses
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

// API Routes - Local Database Implementation

// Attendance routes
app.get('/api/attendance', async (req, res) => {
  try {
    const { date, projectId } = req.query;
    const attendance = await localDB.findAttendance({ date, projectId });
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/attendance', async (req, res) => {
  try {
    console.log('Received attendance data:', req.body);
    
    // Check if record already exists for this date and trade
    const existing = await localDB.findAttendance({ 
      date: req.body.date, 
      projectId: req.body.projectId 
    });
    
    const existingRecord = existing.find(item => 
      item.workerType === req.body.workerType
    );
    
    let result;
    if (existingRecord) {
      // Update existing record
      Object.assign(existingRecord, req.body);
      result = existingRecord;
    } else {
      // Create new record
      result = await localDB.createAttendance(req.body);
    }
    
    console.log('Saved attendance record:', result);
    
    // Return the expected response format
    res.json({ 
      success: true, 
      data: result,
      message: 'Attendance saved successfully'
    });
  } catch (error) {
    console.error('Save attendance error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

app.delete('/api/attendance', async (req, res) => {
  try {
    const { date } = req.query;
    await localDB.deleteAttendance({ date });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Advances routes
app.get('/api/advances', async (req, res) => {
  try {
    const { date, workerName } = req.query;
    const advances = await localDB.findAdvances({ date, workerName });
    res.json(advances);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/advances', async (req, res) => {
  try {
    const advance = await localDB.createAdvance(req.body);
    res.json(advance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/advances/:id', async (req, res) => {
  try {
    await localDB.deleteAdvance(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Projects routes
app.get('/api/projects', async (req, res) => {
  try {
    const projects = await localDB.findProjects();
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    const project = await localDB.createProject(req.body);
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Wages routes
app.get('/api/wages', async (req, res) => {
  try {
    const wages = await localDB.getWages();
    res.json(wages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/wages', async (req, res) => {
  try {
    await localDB.updateWages(req.body);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Data endpoint for frontend initialization
app.get('/api/data', async (req, res) => {
  try {
    const attendance = await localDB.findAttendance();
    const advances = await localDB.findAdvances();
    const wages = await localDB.getWages();
    
    // Return data in the format expected by frontend
    res.json({
      allAttendances: attendance, // Frontend expects this key
      attendance: attendance,
      advances,
      wages
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", database: "local-file" });
});

// Serve static frontend files
app.use(express.static(path.join(__dirname, "frontend")));

// Homepage
app.get("/", (req, res) => {
  if (require("fs").existsSync(path.join(__dirname, "frontend", "index.html"))) {
    res.sendFile(path.join(__dirname, "frontend", "index.html"));
  } else {
    res.send("Attendance Tracker API Live (Local Database)");
  }
});

// Start server
connectDB().then(() => {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌐 Open http://localhost:${PORT} in your browser`);
    console.log(`📊 Using local file-based database`);
  });
}).catch(err => {
  console.error("Critical: Database initialization failed.", err.message);
  process.exit(1);
});
