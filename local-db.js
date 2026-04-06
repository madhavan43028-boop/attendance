const fs = require('fs');
const path = require('path');

// Simple file-based database for local development
class LocalDB {
  constructor() {
    this.dbPath = path.join(__dirname, 'data.json');
    this.data = this.loadData();
  }

  loadData() {
    try {
      if (fs.existsSync(this.dbPath)) {
        return JSON.parse(fs.readFileSync(this.dbPath, 'utf8'));
      }
    } catch (error) {
      console.log('Creating new database file...');
    }
    
    return {
      attendance: [],
      advances: [],
      projects: [],
      wages: {}
    };
  }

  saveData() {
    fs.writeFileSync(this.dbPath, JSON.stringify(this.data, null, 2));
  }

  // Attendance methods
  async findAttendance(filter = {}) {
    let results = this.data.attendance;
    if (filter.date) {
      results = results.filter(item => item.date === filter.date);
    }
    if (filter.projectId) {
      results = results.filter(item => item.projectId === filter.projectId);
    }
    return results;
  }

  async createAttendance(data) {
    const newRecord = { ...data, _id: Date.now().toString() };
    this.data.attendance.push(newRecord);
    this.saveData();
    return newRecord;
  }

  async updateAttendance(filter, updateData) {
    let updated = false;
    this.data.attendance = this.data.attendance.map(record => {
      if (filter.date && record.date === filter.date && 
          filter.workerType && record.workerType === filter.workerType) {
        updated = true;
        return { ...record, ...updateData };
      }
      return record;
    });
    
    if (updated) {
      this.saveData();
    }
    return updated;
  }

  async deleteAttendance(filter) {
    if (filter.date) {
      this.data.attendance = this.data.attendance.filter(item => item.date !== filter.date);
      this.saveData();
    }
  }

  // Advances methods
  async findAdvances(filter = {}) {
    let results = this.data.advances;
    if (filter.date) {
      results = results.filter(item => item.date === filter.date);
    }
    if (filter.workerName) {
      results = results.filter(item => 
        (item.workerName || item.note || '').toLowerCase() === filter.workerName.toLowerCase()
      );
    }
    return results;
  }

  async createAdvance(data) {
    const newRecord = { ...data, _id: Date.now().toString() };
    this.data.advances.push(newRecord);
    this.saveData();
    return newRecord;
  }

  async deleteAdvance(id) {
    this.data.advances = this.data.advances.filter(item => item._id !== id);
    this.saveData();
  }

  // Projects methods
  async findProjects() {
    return this.data.projects;
  }

  async createProject(data) {
    const newRecord = { ...data, _id: Date.now().toString() };
    this.data.projects.push(newRecord);
    this.saveData();
    return newRecord;
  }

  // Wages methods
  async getWages() {
    return this.data.wages || {};
  }

  async updateWages(wages) {
    this.data.wages = wages;
    this.saveData();
  }
}

const localDB = new LocalDB();
module.exports = localDB;
