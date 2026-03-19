const express = require("express");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = 3001;
const JWT_SECRET = "SUPER_SECRET_KEY";

const orders = [
  { id: 1, item: "Laptop", status: "processing" },
  { id: 2, item: "Keyboard", status: "shipped" },
  { id: 3, item: "Headphones", status: "delivered" }
];

app.use(express.json());

app.use((req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const timestamp = new Date().toISOString();
    const username = req.user?.username || "-";
    const durationMs = Date.now() - start;

    console.log(
      `[${timestamp}] ${req.method} ${req.path} ${res.statusCode} user=${username} duration=${durationMs}ms`
    );
  });

  next();
});

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({ message: "Unauthorized" });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }

    return next();
  };
}

app.get("/orders", verifyToken, (req, res) => {
  return res.json(orders);
});

app.delete("/orders/:id", verifyToken, requireRole("admin"), (req, res) => {
  return res.json({ message: "Order deleted" });
});

app.listen(PORT, () => {
  console.log(`Order service running on http://localhost:${PORT}`);
});
