const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });

function analyzeResume(text) {
  // Placeholder AI logic: score and suggestions
  let score = Math.floor(Math.random() * 41) + 60;
  let suggestions = [];
  if (!/experience/i.test(text)) suggestions.push('Add an Experience section.');
  if (!/education/i.test(text)) suggestions.push('Add an Education section.');
  if (!/skills/i.test(text)) suggestions.push('Add a Skills section.');
  if (text.length < 1000) suggestions.push('Resume is too short. Add more details.');
  if (suggestions.length === 0) suggestions.push('Your resume looks good!');
  return { score, suggestions };
}

app.post('/analyze', upload.single('resume'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const filePath = path.join(__dirname, req.file.path);
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(dataBuffer);
    const analysis = analyzeResume(pdfData.text);
    fs.unlinkSync(filePath);
    res.json({ extractedText: pdfData.text, ...analysis });
  } catch (e) {
    fs.unlinkSync(filePath);
    res.status(500).json({ error: 'Failed to process PDF' });
  }
});

app.listen(PORT);
