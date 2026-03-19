const express = require("express");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = 3000;
const JWT_SECRET = "SUPER_SECRET_KEY";

// In-memory hardcoded users as required by the demo.
const users = [
  { id: 1, username: "alice", password: "1234", role: "admin" },
  { id: 2, username: "bob", password: "1234", role: "viewer" }
];

app.use(express.json());

app.use((req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const timestamp = new Date().toISOString();
    const username = req.user?.username || req.body?.username || "-";
    const durationMs = Date.now() - start;

    console.log(
      `[${timestamp}] ${req.method} ${req.path} ${res.statusCode} user=${username} duration=${durationMs}ms`
    );
  });

  next();
});

app.post("/login", (req, res) => {
  const { username, password } = req.body || {};
  const user = users.find(
    (entry) => entry.username === username && entry.password === password
  );

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
      iss: "auth-service"
    },
    JWT_SECRET,
    { expiresIn: "1h" }
  );

  return res.json({ token });
});

app.listen(PORT, () => {
  console.log(`Auth service running on http://localhost:${PORT}`);
});
