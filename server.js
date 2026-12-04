const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Folder where all complaint JSON files will be saved
const COMPLAINTS_DIR = path.join(__dirname, 'complaints');

// Auto-create the complaints folder if it doesn't exist
if (!fs.existsSync(COMPLAINTS_DIR)) {
  fs.mkdirSync(COMPLAINTS_DIR, { recursive: true });
  console.log(`📁 Created complaints folder at: ${COMPLAINTS_DIR}`);
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─────────────────────────────────────────────
// API: Save a new complaint
// ─────────────────────────────────────────────
app.post('/api/complaint', (req, res) => {
  try {
    const complaint = req.body;

    if (!complaint.complaintId || !complaint.name) {
      return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }

    // File name = complaintId.json  (e.g. CMP-20260916-0001.json)
    const fileName = `${complaint.complaintId}.json`;
    const filePath = path.join(COMPLAINTS_DIR, fileName);

    fs.writeFileSync(filePath, JSON.stringify(complaint, null, 2), 'utf8');

    console.log(`✅ Complaint saved: ${fileName}`);
    res.json({ success: true, message: 'Complaint saved successfully.', fileName });
  } catch (err) {
    console.error('Error saving complaint:', err);
    res.status(500).json({ success: false, message: 'Failed to save complaint.' });
  }
});

// ─────────────────────────────────────────────
// API: Get all complaints (for history page)
// ─────────────────────────────────────────────
app.get('/api/complaints', (req, res) => {
  try {
    const files = fs.readdirSync(COMPLAINTS_DIR).filter(f => f.endsWith('.json'));
    const complaints = files.map(file => {
      const data = fs.readFileSync(path.join(COMPLAINTS_DIR, file), 'utf8');
      return JSON.parse(data);
    });

    // Sort newest first
    complaints.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({ success: true, complaints });
  } catch (err) {
    console.error('Error reading complaints:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch complaints.' });
  }
});

// ─────────────────────────────────────────────
// API: Get single complaint by ID
// ─────────────────────────────────────────────
app.get('/api/complaint/:id', (req, res) => {
  try {
    const filePath = path.join(COMPLAINTS_DIR, `${req.params.id}.json`);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    res.json({ success: true, complaint: data });
  } catch (err) {
    console.error('Error reading complaint:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch complaint.' });
  }
});

// ─────────────────────────────────────────────
// API: Delete a complaint by ID
// ─────────────────────────────────────────────
app.delete('/api/complaint/:id', (req, res) => {
  try {
    const filePath = path.join(COMPLAINTS_DIR, `${req.params.id}.json`);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    fs.unlinkSync(filePath);
    res.json({ success: true, message: 'Complaint deleted.' });
  } catch (err) {
    console.error('Error deleting complaint:', err);
    res.status(500).json({ success: false, message: 'Failed to delete complaint.' });
  }
});

// ─────────────────────────────────────────────
// Start server
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚔 Police Complaint System running at http://localhost:${PORT}`);
  console.log(`📂 Complaints are saved to: ${COMPLAINTS_DIR}\n`);
});
