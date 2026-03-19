# Secure Microservices Security Demo

This demo includes 3 Node.js microservices:

- `auth-service` (port `3000`): login and JWT issuing
- `order-service` (port `3001`): protected API with JWT + RBAC checks
- `gateway` (port `8080`): rate limiting and request forwarding

No database or Docker is used. Everything runs with `node index.js`.

## 1. Install dependencies

Run `npm install` in each service folder:

```bash
cd auth-service && npm install
cd ../order-service && npm install
cd ../gateway && npm install
```

## 2. Start all services

Start in this order:

1. Auth Service
2. Order Service
3. Gateway (last, because it forwards traffic to both services)

Use 3 terminals:

```bash
# Terminal 1
cd auth-service
npm start
```

```bash
# Terminal 2
cd order-service
npm start
```

```bash
# Terminal 3
cd gateway
npm start
```

## 2.1 Open the web UI (optional but easier to demo)

After all 3 services are running, open:

```text
http://localhost:8080
```

You can perform all scenes directly from the UI:

- Login as `alice` or `bob`
- Copy/inspect JWT payload
- Call `GET /orders` and `DELETE /orders/1`
- Run rate-limit test (15 requests)

## 3. Demo script

### Scene 1 — No token

```bash
curl http://localhost:8080/orders
# Expected: 401 Unauthorized
```

### Scene 2 — Login and get JWT

```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "alice", "password": "1234"}'
# Expected: { "token": "<jwt>" }
# Tip: paste token at https://jwt.io to inspect Header/Payload/Signature
```

### Scene 3a — Valid token, authorized role

```bash
curl http://localhost:8080/orders \
  -H "Authorization: Bearer <TOKEN>"
# Expected: 200 OK with order list
```

### Scene 3b — Valid token, wrong role

```bash
# Login as bob (viewer role) first, then:
curl -X DELETE http://localhost:8080/orders/1 \
  -H "Authorization: Bearer <BOB_TOKEN>"
# Expected: 403 Forbidden
```

### Scene 4 — Rate limiting

```bash
for i in {1..15}; do
  curl -s -o /dev/null -w "Request $i: %{http_code}\n" \
    http://localhost:8080/orders \
    -H "Authorization: Bearer <TOKEN>"
done
# Expected: requests 1-10 return 200, requests 11-15 return 429
```

## 4. Convenience tip for token variable

After Scene 2, copy the token and set a shell variable:

```bash
TOKEN="paste_token_here"
curl http://localhost:8080/orders -H "Authorization: Bearer $TOKEN"
```

## Notes

- JWT secret in this demo is hardcoded as `SUPER_SECRET_KEY`.
- Users are in-memory only:
  - `alice / 1234` -> `admin`
  - `bob / 1234` -> `viewer`
- All 3 services log: timestamp, method, path, status code, username (if available).
