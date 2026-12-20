const express = require("express");
const { z } = require("zod");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json()); // parses JSON request bodies

// ---------- Sample data ----------
let users = [
  { id: 1, name: "Aman", email: "aman@example.com" },
  { id: 2, name: "Riya", email: "riya@example.com" },
];
let nextId = 3;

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
    req.body = result.data; // cleaned data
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

// ---------- Routes ----------
app.get("/", (req, res) => {
  res.json({ message: "Welcome to the API" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

app.get("/users", (req, res) => {
  res.json(users);
});

app.get("/users/:id", validateParams(idSchema), (req, res, next) => {
  const user = users.find((u) => u.id === req.validId);
  if (!user) return next(new AppError(404, "NOT_FOUND", "User not found"));
  res.json(user);
});

app.post("/users", validateBody(userSchema), (req, res) => {
  const user = { id: nextId++, ...req.body };
  users.push(user);
  res.status(201).json(user);
});

app.put("/users/:id", validateParams(idSchema), validateBody(userSchema), (req, res, next) => {
  const index = users.findIndex((u) => u.id === req.validId);
  if (index === -1) return next(new AppError(404, "NOT_FOUND", "User not found"));
  users[index] = { id: req.validId, ...req.body };
  res.json(users[index]);
});

// ---------- 404 handler (after all routes) ----------
app.use((req, res, next) => {
  next(new AppError(404, "ROUTE_NOT_FOUND", `Route not found: ${req.method} ${req.originalUrl}`));
});

// ---------- Central error handler (must be LAST, with 4 arguments) ----------
app.use((err, req, res, next) => {
  // Broken JSON sent by the client
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: { code: "INVALID_JSON", message: "Request body is not valid JSON" },
    });
  }

  // Errors we created on purpose
  if (err instanceof AppError) {
    const body = { code: err.code, message: err.message };
    if (err.details) body.details = err.details;
    return res.status(err.status).json({ error: body });
  }

  // Anything unexpected: log it on the server, send a safe message to the client
  console.error(err);
  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Something went wrong on the server" },
  });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));