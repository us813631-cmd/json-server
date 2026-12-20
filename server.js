const express = require("express");
const { z } = require("zod");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ---------- Custom error class ----------
class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// ---------- Schemas ----------
const userSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Email must be a valid email address"),
  age: z.number().int().min(0).max(120).optional(),
});

const idSchema = z.object({
  id: z.coerce.number().int().positive("id must be a positive whole number"),
});

// ---------- Validation middleware ----------
function formatIssues(error) {
  return error.issues.map((i) => ({
    field: i.path.join(".") || "(body)",
    message: i.message,
  }));
}

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new AppError(400, "VALIDATION_ERROR", "Invalid request body", formatIssues(result.error)));
    }
    req.body = result.data;
    next();
  };
}

function validateParams(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return next(new AppError(400, "VALIDATION_ERROR", "Invalid URL parameter", formatIssues(result.error)));
    }
    req.validId = result.data.id;
    next();
  };
}

// ---------- Prepared (parameterised) queries ----------
const q = {
  all: db.prepare("SELECT id, name, email, age FROM users ORDER BY id"),
  byId: db.prepare("SELECT id, name, email, age FROM users WHERE id = ?"),
  insert: db.prepare("INSERT INTO users (name, email, age) VALUES (?, ?, ?)"),
  update: db.prepare("UPDATE users SET name = ?, email = ?, age = ? WHERE id = ?"),
  remove: db.prepare("DELETE FROM users WHERE id = ?"),
};

// ---------- Routes ----------
app.get("/", (req, res) => {
  res.json({ message: "Welcome to the API" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

app.get("/users", (req, res) => {
  res.json(q.all.all());
});

app.get("/users/:id", validateParams(idSchema), (req, res, next) => {
  const user = q.byId.get(req.validId);
  if (!user) return next(new AppError(404, "NOT_FOUND", "User not found"));
  res.json(user);
});

app.post("/users", validateBody(userSchema), (req, res) => {
  const { name, email, age } = req.body;
  const info = q.insert.run(name, email, age ?? null);
  res.status(201).json(q.byId.get(info.lastInsertRowid));
});

app.put("/users/:id", validateParams(idSchema), validateBody(userSchema), (req, res, next) => {
  const { name, email, age } = req.body;
  const info = q.update.run(name, email, age ?? null, req.validId);
  if (info.changes === 0) return next(new AppError(404, "NOT_FOUND", "User not found"));
  res.json(q.byId.get(req.validId));
});

app.delete("/users/:id", validateParams(idSchema), (req, res, next) => {
  const info = q.remove.run(req.validId);
  if (info.changes === 0) return next(new AppError(404, "NOT_FOUND", "User not found"));
  res.status(204).end();
});

// ---------- 404 handler ----------
app.use((req, res, next) => {
  next(new AppError(404, "ROUTE_NOT_FOUND", `Route not found: ${req.method} ${req.originalUrl}`));
});

// ---------- Central error handler (LAST) ----------
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: { code: "INVALID_JSON", message: "Request body is not valid JSON" },
    });
  }

  // Duplicate email (UNIQUE constraint in the database)
  if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
    return res.status(409).json({
      error: { code: "DUPLICATE", message: "A user with this email already exists" },
    });
  }

  if (err instanceof AppError) {
    const body = { code: err.code, message: err.message };
    if (err.details) body.details = err.details;
    return res.status(err.status).json({ error: body });
  }

  console.error(err);
  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Something went wrong on the server" },
  });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));