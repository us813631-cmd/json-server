const express = require("express");
const app = express();
const PORT = 3000;

// Sample data
const users = [
  { id: 1, name: "Aman" },
  { id: 2, name: "Riya" },
];

// Route 1: GET /
app.get("/", (req, res) => {
  res.json({ message: "Welcome to the API" });
});

// Route 2: GET /users
app.get("/users", (req, res) => {
  res.json(users);
});

// Route 3: GET /users/:id
app.get("/users/:id", (req, res) => {
  const user = users.find((u) => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

// Route 4: GET /health
app.get("/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// 404 handler (must be LAST, after all routes)
app.use((req, res) => {
  res.status(404).json({ error: "Route not found", path: req.originalUrl });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));