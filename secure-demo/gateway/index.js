const express = require("express");
const rateLimit = require("express-rate-limit");
const { createProxyMiddleware } = require("http-proxy-middleware");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = 8080;

app.use(express.static("public"));

app.use((req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const timestamp = new Date().toISOString();
    const username = extractUsernameFromAuthHeader(req.headers.authorization);
    const durationMs = Date.now() - start;

    console.log(
      `[${timestamp}] ${req.method} ${req.path} ${res.statusCode} user=${username} duration=${durationMs}ms`
    );
  });

  next();
});

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, slow down" }
});

app.use(limiter);

app.use(
  "/auth",
  createProxyMiddleware({
    target: "http://localhost:3000",
    changeOrigin: true,
    pathRewrite: { "^/auth": "" }
  })
);

app.use(
  createProxyMiddleware({
    pathFilter: "/orders",
    target: "http://localhost:3001",
    changeOrigin: true
  })
);

function extractUsernameFromAuthHeader(authorizationHeader) {
  if (!authorizationHeader) {
    return "-";
  }

  const [scheme, token] = authorizationHeader.split(" ");
  if (scheme !== "Bearer" || !token) {
    return "-";
  }

  const decoded = jwt.decode(token);
  return decoded?.username || "-";
}

app.listen(PORT, () => {
  console.log(`Gateway running on http://localhost:${PORT}`);
});
