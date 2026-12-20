const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(process.env.DB_FILE || path.join(__dirname, "data.sqlite"));
db.pragma("foreign_keys = ON");

module.exports = db;