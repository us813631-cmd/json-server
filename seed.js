const db = require("./db");

const users = [
  { name: "Aman", email: "aman@example.com", age: 21 },
  { name: "Riya", email: "riya@example.com", age: 20 },
  { name: "Karan", email: "karan@example.com", age: null },
];

const insert = db.prepare(
  "INSERT OR IGNORE INTO users (name, email, age) VALUES (?, ?, ?)"
);

db.transaction(() => {
  for (const u of users) insert.run(u.name, u.email, u.age);
})();

console.log("Seeded", users.length, "users");