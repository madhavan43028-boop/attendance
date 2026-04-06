const express = require('express');
const router = express.Router();
const Project = require('../models/Project');

// GET all projects
router.get('/', async (req, res) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    res.json({ data: projects });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Create a project
router.post('/', async (req, res) => {
  try {
    const { name, type, area, startDate } = req.body;
    const project = new Project({
      name,
      type,
      area,
      startDate: new Date(startDate)
    });
    const savedProject = await project.save();
    res.status(201).json({ data: savedProject });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT Update project costs
router.put('/:id', async (req, res) => {
  try {
    const { costs } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    if (costs) {
      project.costs.civil = costs.civil !== undefined ? costs.civil : project.costs.civil;
      project.costs.electrical = costs.electrical !== undefined ? costs.electrical : project.costs.electrical;
      project.costs.plumbing = costs.plumbing !== undefined ? costs.plumbing : project.costs.plumbing;
      project.costs.painting = costs.painting !== undefined ? costs.painting : project.costs.painting;
      
      // Automatic total calculation
      project.total = project.costs.civil + project.costs.electrical + project.costs.plumbing + project.costs.painting;
    }

    const updatedProject = await project.save();
    res.json({ data: updatedProject });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE a project
router.delete('/:id', async (req, res) => {
  try {
    await Project.findByIdAndDelete(req.params.id);
    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
