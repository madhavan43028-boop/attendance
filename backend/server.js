require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");

const app = express();

// Connect DB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files (deployment ready)
app.use(express.static(path.join(__dirname, "../frontend")));

// API Routes
const apiRoutes = require("./routes/api");
app.use("/api", apiRoutes);

// Fallback to index.html for unknown routes (SPA like behavior)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, "../frontend", "index.html"));
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
