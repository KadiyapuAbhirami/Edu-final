require("dotenv").config();
console.log("Combined EduPrint Server starting...");

const express = require("express");
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User.js');
const multer = require("multer");
const pdfParse = require("pdf-parse");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const db = require("./uploads/db.js");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve frontend static files
app.use(express.static("public"));

// Serve uploads directory
app.use('/uploads', express.static('uploads'));

// Serve material app as /material (to avoid conflict)
app.use('/material', express.static(path.join(__dirname, '../edu-complete-Material-main/public')));

const upload = multer({ dest: "uploads/" });

// Sessions storage for AI app
const sessions = new Map();

// ---------------- AI FUNCTIONS FROM MATERIAL SERVER ----------------
function extractTopicsFromBlock(blockText) {
  blockText = blockText.replace(/UNIT\s*[-: ]?\s*(\d+|[IVX]+)/gi, "");
  blockText = blockText.replace(/\r/g, " ");

  // 🔥 Important fix: normalize spaces
  blockText = blockText.replace(/\n/g, ",");
  blockText = blockText.replace(/\s+/g, " ");

  // 🔥 split only by commas
  let topics = blockText.split(",");

  topics = topics
    .map(t => t.trim())
    .filter(t => t.length > 3);

  // 🔥 remove duplicates
  topics = [...new Set(topics)];

  return topics;
}

function romanToInt(roman) {
  const values = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0, prevValue = 0;
  for (let i = roman.length - 1; i >= 0; i--) {
    const value = values[roman[i]] || 0;
    if (value < prevValue) total -= value; else total += value;
    prevValue = value;
  }
  return total;
}

function extractUnits(text) {
    text = text.replace(/\r/g, '');
    text = text.replace(/[–—]/g, "-");

    // Split text into blocks starting with "UNIT <number or roman>"
    const rawUnits = text.split(/(?=UNIT\s*[- ]*(\d+|[IVX]+))/i);
    const units = [];

    rawUnits.forEach((block, index) => {
        const match = block.match(/UNIT\s*[- ]*(\d+|[IVX]+)/i);
        if (!match) return;  // skip if no UNIT found

        let unitNumRaw = match[1];
        let unitNum = parseInt(unitNumRaw);

        if (isNaN(unitNum)) {
            // Convert Roman numerals to integer
            unitNum = romanToInt(unitNumRaw.toUpperCase());
        }

        if (!unitNum) unitNum = index + 1; // fallback if parsing fails

        const cleanBlock = block.replace(/UNIT\s*[-:]?\s*(\d+|[IVX]+)/gi, "");
        const topics = extractTopicsFromBlock(cleanBlock);

        units.push({ num: unitNum, topics });
    });

    return units;
}

function generateContent(topic, subject) {
  topic = topic.replace(/UNIT\\s*[IVX0-9]*/gi, "").replace(/\\s+/g, " ").trim();
  return `
Definition:
${topic} is a fundamental concept in ${subject}. It explains the basic idea and forms the foundation for understanding advanced topics in this subject.

Explanation:
In ${subject}, ${topic} plays a very important role in both theoretical and practical aspects. It helps students understand how systems work, how decisions are made, and how different components interact with each other. This concept is widely used in real-world scenarios and forms the base for solving complex problems.

Key Points:
- ${topic} is a core concept in ${subject}
- Helps in understanding system behavior
- Important for academic exams and interviews
- Used in solving real-world problems
- Connects with multiple concepts in ${subject}
- Improves analytical thinking skills

Applications:
- Used in software development and system design
- Applied in Artificial Intelligence and Machine Learning
- Helps in automation and decision-making systems
- Used in data analysis and prediction models
- Important in industry-level implementations

Conclusion:
Understanding ${topic} gives a strong foundation in ${subject}. It helps in building problem-solving skills and prepares students for both academic and real-world challenges.
`;
}

function getSessionKey(text) {
  return text.substring(0, 50);
}

function processSyllabus(syllabus, subject, action) {
  const sessionKey = getSessionKey(syllabus);
  let session = sessions.get(sessionKey);
  if (!session || action === "first") {
    const units = extractUnits(syllabus);
    session = { units, currentUnitIndex: 0 };
    sessions.set(sessionKey, session);
  }
  if (action === "next") {
    session.currentUnitIndex = Math.min(session.currentUnitIndex + 1, session.units.length - 1);
  }
  const currentUnit = session.units[session.currentUnitIndex] || session.units[0];
  let finalOutput = `UNIT ${currentUnit.num}: ${subject}\n\n`;
  
  for (let topic of currentUnit.topics) {

  // 🔥 CLEAN + FORMAT TITLE
  let cleanTopic = topic
    .replace(/:/g, "")        // remove :
    .replace(/\s+/g, " ")     // remove extra spaces
    .trim();

  let heading = cleanTopic.toUpperCase(); // FULL CAPS

  finalOutput += `📌 ${heading}\n\n`;
  finalOutput += generateContent(cleanTopic, subject);
  finalOutput += `\n\n`;
}
  return { session, currentUnit, finalOutput };
}

// ---------------- AI ROUTES ----------------
app.post("/api/generate", (req, res) => {
  try {
    const { syllabus, subject, action } = req.body;
    if (!syllabus) return res.json({ success: false, message: "Syllabus missing" });
    const result = processSyllabus(syllabus, subject, action);
    res.json({ success: true, unit: result.currentUnit.num, notes: result.finalOutput });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
});

app.post("/api/download-pdf", async (req, res) => {
  try {
    let { html } = req.body;
    if (!html) return res.status(400).send("No HTML provided");

    // 🔥 STEP 1: Convert TEXT → HTML properly
    let formattedHTML = html
      .replace(/\n/g, "<br>")
      .replace(/📌 ([^\n]+)/g, '<div class="topic">📌 $1</div>')// headings
      .replace(/Definition:/g, "<b>Definition:</b><br>")
      .replace(/Explanation:/g, "<b>Explanation:</b><br>")
      .replace(/Key Points:/g, "<b>Key Points:</b><br>")
      .replace(/Applications:/g, "<b>Applications:</b><br>")
      .replace(/Conclusion:/g, "<b>Conclusion:</b><br>")
      .replace(/- /g, "• "); // bullets

    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"]
    });

    const page = await browser.newPage();

    // 🔥 STEP 2: FULL HTML with styling
    await page.setContent(`
  <html>
  <head>
    <style>
      body {
        font-family: Arial;
        padding: 20px;
        line-height: 1.6;
      }

      .topic {
        color: red; /* 🔥 testing purpose */
        font-weight: bold;
        font-size: 20px;
      }
    </style>
  </head>

  <body>
    <div id="content"></div>

    <script>
      document.getElementById("content").innerHTML = \`${formattedHTML}\`;
    </script>
  </body>
  </html>
`);

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true
    });

    await browser.close();

    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": "attachment; filename=Notes.pdf"
    });

    res.send(pdf);

  } catch (err) {
    console.error("PDF ERROR:", err);
    res.status(500).send("PDF generation failed: " + err.message);
  }
});

// ---------------- MATERIALS API ROUTES ----------------
app.get('/api/materials', async (req, res) => {
  try {
    const materials = await db.getAllFacultyUploads();
    res.json({ success: true, materials: materials.filter(m => m.status === 'Approved') });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching materials' });
  }
});

app.post('/api/approve-material', async (req, res) => {
  try {
    const { subject, html } = req.body;
    const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage();
    await page.setContent(`
      <html>
        <head><style>body{font-family: Arial; padding: 20px; line-height: 1.6;} .topic{color: red; font-weight: bold; font-size: 20px;}</style></head>
        <body>${html}</body>
      </html>
    `);
    const pdfBuffer = await page.pdf({ format: 'A4' });
    await browser.close();

    const filename = `ai_material_${Date.now()}.pdf`;
    const filepath = path.join(__dirname, 'uploads', filename);
    fs.writeFileSync(filepath, pdfBuffer);

    const uploadData = {
      fileName: filename,
      fileType: 'application/pdf',
      fileSize: pdfBuffer.length,
      materialType: 'AI Generated Study Material',
      subject: subject,
      description: 'Approved AI-generated study material',
      status: 'Approved'
    };
    const material = await db.saveFacultyUpload(uploadData);
    res.json({ success: true, message: 'Material approved and saved', id: material._id });
  } catch (error) {
    console.error('Approve material error:', error);
    res.status(500).json({ success: false, message: 'Approval failed' });
  }
});

app.delete('/api/materials/:id', async (req, res) => {
  try {
    await db.FacultyUpload.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

// ---------------- FRONTEND ROUTES (JWT, Auth, Faculty APIs) ----------------

// const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: "Too many login attempts" });


const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ success: false, message: "Access token required" });
  jwt.verify(token, process.env.JWT_SECRET || "secret", (err, user) => {
    if (err) return res.status(403).json({ success: false, message: "Invalid token" });
    req.user = user;
    next();
  });
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Admin access required" });
  next();
};

app.post("/api/register", async (req, res) => {
  try {
    let { username, email, password, role } = req.body;
    username = username.trim().toLowerCase();
    const existingUser = await User.findOne({ username });
    if (existingUser) return res.json({ success: false, message: "User already exists" });
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, email, password: hashedPassword, role });
    await newUser.save();
    res.json({ success: true, message: "Account created successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});


app.post("/api/login", async (req, res) => {

  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.json({ success: false, message: "Invalid credentials" });
    }
    res.json({ success: true, user, token: jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || "secret") });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

app.get("/api/admin/students", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const students = await db.getAllStudentSelections();
    res.json({ success: true, students });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

app.get("/api/admin/faculty", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const uploads = await db.getAllFacultyUploads();
    const generations = await db.getAllFacultyGenerations();
    const profiles = await db.getAllFacultyProfiles();
    res.json({ success: true, uploads, generations, profiles });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

app.post("/api/faculty/upload", async (req, res) => {
  try {
    const uploadData = req.body;
    uploadData.status = 'Approved';
    const upload = await db.saveFacultyUpload(uploadData);
    
    // Save base64 file to disk
    if (uploadData.fileData) {
      const base64Data = uploadData.fileData.replace(/^data:[^;]+;base64,/, '');
      const ext = path.extname(uploadData.fileName) || '.pdf';
      const filename = `faculty_material_${upload._id}${ext}`;
      const filepath = path.join(__dirname, 'uploads', filename);
      fs.writeFileSync(filepath, base64Data, 'base64');
      
      // Update DB with filename (remove fileData to save space)
      await db.FacultyUpload.findByIdAndUpdate(upload._id, {
        fileName: filename,
        fileData: null  // Clear large base64 from DB
      });
    }
    
    res.json({ success: true, message: "Material uploaded & approved!", uploadId: upload._id });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: "Upload failed" });
  }
});


app.post("/api/faculty/generate-material", authenticateToken, async (req, res) => {
  if (req.user.role !== "faculty") return res.status(403).json({ success: false, message: "Faculty access required" });
  try {
    const generation = await db.saveFacultyGeneration(req.body);
    res.json({ success: true, message: "Generation started", generationId: generation._id });
  } catch (error) {
    res.status(500).json({ success: false, message: "Generation failed" });
  }
});

// Root
app.get("/", (req, res) => res.send("Combined EduPrint Hub Server Working"));

// DB connect
async function startServer() {
  try {
    await db.connectDB();
    console.log("Database connected successfully");

    app.listen(PORT, () => {
      console.log(`Combined Server running on http://localhost:${PORT}`);
      console.log(`Frontend: http://localhost:${PORT}`);
      console.log(`Material app: http://localhost:${PORT}/material`);
    });
  } catch (error) {
    console.error('Server startup failed:', error);
    process.exit(1);
  }
}

startServer();

process.on("uncaughtException", (err) => console.error("Uncaught Exception:", err));
process.on("unhandledRejection", (err) => console.error("Unhandled Rejection:", err));

// Global error handling middleware
app.use((err, req, res, next) => {
  console.error("Global error:", err.stack);
  res.status(500).json({ success: false, message: "Internal server error" });
});