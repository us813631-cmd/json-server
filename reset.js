const fs = require("fs");
const path = require("path");

for (const f of ["data.sqlite", "data.sqlite-wal", "data.sqlite-shm"]) {
  fs.rmSync(path.join(__dirname, f), { force: true });
}
console.log("Database deleted");