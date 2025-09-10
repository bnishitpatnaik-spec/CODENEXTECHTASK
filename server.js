// server.js
const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// connect to SQLite (creates file if not exists)
const db = new sqlite3.Database("./eventsphere.db");

// create tables if not exist
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      description TEXT,
      date TEXT,
      location TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      event_id INTEGER,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(event_id) REFERENCES events(id)
    )
  `);
});

// --- API Endpoints ---

// Signup
app.post("/signup", (req, res) => {
  const { email, password } = req.body;
  db.run(
    "INSERT INTO users (email, password) VALUES (?, ?)",
    [email, password],
    function (err) {
      if (err) return res.status(400).json({ error: "User already exists" });
      res.json({ id: this.lastID, email });
    }
  );
});

// Login
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  db.get(
    "SELECT * FROM users WHERE email = ? AND password = ?",
    [email, password],
    (err, row) => {
      if (row) res.json({ success: true, userId: row.id });
      else res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  );
});

// Create Event
app.post("/events", (req, res) => {
  const { title, description, date, location } = req.body;
  db.run(
    "INSERT INTO events (title, description, date, location) VALUES (?, ?, ?, ?)",
    [title, description, date, location],
    function (err) {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ id: this.lastID, title, description, date, location });
    }
  );
});

// List Events
app.get("/events", (req, res) => {
  db.all("SELECT * FROM events", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Register for event
app.post("/register", (req, res) => {
  const { userId, eventId } = req.body;
  db.run(
    "INSERT INTO registrations (user_id, event_id) VALUES (?, ?)",
    [userId, eventId],
    function (err) {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ success: true });
    }
  );
});

// List registrations for a user
app.get("/my-registrations/:userId", (req, res) => {
  const userId = req.params.userId;
  db.all(
    `SELECT e.* FROM events e
     JOIN registrations r ON e.id = r.event_id
     WHERE r.user_id = ?`,
    [userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// --- Start server ---
app.listen(3000, () => {
  console.log("✅ EventSphere backend running at http://localhost:3000");
});
