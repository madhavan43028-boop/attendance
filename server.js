require("dotenv").config();
// Force Google DNS to bypass restrictive local network DNS that blocks MongoDB Atlas SRV lookups
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");

// Import Root Routes
const attendanceRoutes = require("./routes/attendanceRoutes");
const advanceRoutes = require("./routes/advanceRoutes");
const apiRoutes = require("./routes/apiRoutes");

const app = express();

// Middleware
app.use(cors({
  origin: ['https://attendanceinfovalley.netlify.app', 'http://localhost:5000', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Disable HTTP caching for all API responses so the browser always gets fresh data
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

// Main App API Routes
app.use("/api/attendance", attendanceRoutes);
app.use("/api/advances", advanceRoutes);
app.use("/api/projects", require("./routes/projectRoutes")); // Added project management
app.use("/api", apiRoutes); // Handles /api/data and /api/wages for persistence on refresh

// Database Connection then Server Start
connectDB().then(() => {
  // Serve static frontend files
  if (require("fs").existsSync(path.join(__dirname, "frontend"))) {
    app.use(express.static(path.join(__dirname, "frontend")));
  }

  // Homepage or Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", database: "connected" });
  });

  app.get("/", (req, res) => {
    if (require("fs").existsSync(path.join(__dirname, "frontend", "index.html"))) {
      res.sendFile(path.join(__dirname, "frontend", "index.html"));
    } else {
      res.send("Attendance Tracker API Live (MongoDB Atlas Integrated)");
    }
  });

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}).catch(err => {
  console.error("Critical: Database connection failed.", err.message);
  process.exit(1);
});
