const express = require("express");
const cors = require("cors");
const multer = require("multer");
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(express.json());

// Photos is folder mein save hongi
const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });
app.use("/uploads", express.static(uploadDir));

// Database + table
const db = new Database(path.join(__dirname, "assets.db"));
db.exec(`
  CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    photo_path TEXT,
    source TEXT NOT NULL DEFAULT 'manual',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

// Image upload settings
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // max 5MB
  fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith("image/")),
});

// Naya record
app.post("/api/assets", upload.single("photo"), (req, res) => {
  const { asset_id, category, source } = req.body;
  if (!asset_id || !category) {
    return res.status(400).json({ error: "asset_id and category are required" });
  }
  try {
    const info = db
      .prepare(
        "INSERT INTO assets (asset_id, category, photo_path, source) VALUES (?, ?, ?, ?)"
      )
      .run(
        asset_id,
        category,
        req.file ? "/uploads/" + req.file.filename : null,
        source || "manual"
      );
    const row = db.prepare("SELECT * FROM assets WHERE id = ?").get(info.lastInsertRowid);
    res.status(201).json(row);
  } catch (e) {
    if (e.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ error: "Asset ID already exists" });
    }
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
});

// Sab records + search (?asset_id=...)
app.get("/api/assets", (req, res) => {
  const q = req.query.asset_id;
  const rows = q
    ? db.prepare("SELECT * FROM assets WHERE asset_id LIKE ? ORDER BY id DESC").all(`%${q}%`)
    : db.prepare("SELECT * FROM assets ORDER BY id DESC").all();
  res.json(rows);
});

// Ek record
app.get("/api/assets/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM assets WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Not found" });
  res.json(row);
});


// Record edit karo (asset_id, category, aur optional nayi photo)
app.put("/api/assets/:id", upload.single("photo"), (req, res) => {
  const row = db.prepare("SELECT * FROM assets WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Not found" });

  const asset_id = (req.body.asset_id || row.asset_id).trim();
  const category = req.body.category || row.category;
  let photo_path = row.photo_path;

  // Nayi photo aayi to purani file delete karo
  if (req.file) {
    if (row.photo_path) {
      fs.unlink(path.join(__dirname, row.photo_path), () => {});
    }
    photo_path = "/uploads/" + req.file.filename;
  }

  try {
    db.prepare(
      "UPDATE assets SET asset_id = ?, category = ?, photo_path = ? WHERE id = ?"
    ).run(asset_id, category, photo_path, req.params.id);
    res.json(db.prepare("SELECT * FROM assets WHERE id = ?").get(req.params.id));
  } catch (e) {
    if (e.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ error: "Asset ID already exists" });
    }
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
});

// Record delete karo (photo file bhi hat jati hai)
app.delete("/api/assets/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM assets WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Not found" });

  db.prepare("DELETE FROM assets WHERE id = ?").run(req.params.id);
  if (row.photo_path) {
    fs.unlink(path.join(__dirname, row.photo_path), () => {});
  }
  res.json({ success: true });
});




// 0.0.0.0 ka matlab: network ke doosre devices bhi connect kar sakte hain
app.listen(5000, "0.0.0.0", () => console.log("Server running on port 5000"));