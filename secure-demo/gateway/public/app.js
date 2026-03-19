const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const tokenInput = document.getElementById("token");

const metaUsername = document.getElementById("meta-username");
const metaRole = document.getElementById("meta-role");
const metaExp = document.getElementById("meta-exp");

const ordersOutput = document.getElementById("orders-output");
const rateOutput = document.getElementById("rate-output");
const appLog = document.getElementById("app-log");

const getOrdersBtn = document.getElementById("btn-get-orders");
const deleteOrderBtn = document.getElementById("btn-delete-order");
const rateBtn = document.getElementById("btn-rate-test");

for (const button of document.querySelectorAll(".quick-users button")) {
  button.addEventListener("click", () => {
    const user = button.dataset.user;
    usernameInput.value = user;
    passwordInput.value = "1234";
  });
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  const result = await apiRequest("POST", "/auth/login", { username, password });

  if (result.ok && result.data?.token) {
    tokenInput.value = result.data.token;
    hydrateTokenMeta(result.data.token);
    writeLog(`Login success for ${username}`);
  } else {
    writeLog(`Login failed for ${username}: ${readErrorMessage(result)}`);
  }

  ordersOutput.textContent = formatResult(result);
});

getOrdersBtn.addEventListener("click", async () => {
  const result = await apiRequest("GET", "/orders");
  ordersOutput.textContent = formatResult(result);
});

deleteOrderBtn.addEventListener("click", async () => {
  const result = await apiRequest("DELETE", "/orders/1");
  ordersOutput.textContent = formatResult(result);
});

rateBtn.addEventListener("click", async () => {
  rateBtn.disabled = true;
  rateOutput.textContent = "Running 15 requests...\n";

  for (let i = 1; i <= 15; i += 1) {
    const response = await fetch("/orders", {
      headers: buildAuthHeaders()
    });

    rateOutput.textContent += `Request ${i}: ${response.status}\n`;
  }

  writeLog("Rate test completed (15 requests)");
  rateBtn.disabled = false;
});

tokenInput.addEventListener("input", () => {
  hydrateTokenMeta(tokenInput.value.trim());
});

function buildAuthHeaders() {
  const token = tokenInput.value.trim();
  if (!token) {
    return {};
  }

  return { Authorization: `Bearer ${token}` };
}

async function apiRequest(method, path, body) {
  try {
    const response = await fetch(path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...buildAuthHeaders()
      },
      body: body ? JSON.stringify(body) : undefined
    });

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    writeLog(`${method} ${path} -> ${response.status}`);
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    writeLog(`${method} ${path} -> network error`);
    return { ok: false, status: 0, data: { message: error.message } };
  }
}

function hydrateTokenMeta(token) {
  if (!token) {
    metaUsername.textContent = "-";
    metaRole.textContent = "-";
    metaExp.textContent = "-";
    return;
  }

  const parts = token.split(".");
  if (parts.length < 2) {
    metaUsername.textContent = "invalid";
    metaRole.textContent = "invalid";
    metaExp.textContent = "invalid";
    return;
  }

  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    metaUsername.textContent = payload.username || "-";
    metaRole.textContent = payload.role || "-";
    metaExp.textContent = payload.exp
      ? new Date(payload.exp * 1000).toLocaleString()
      : "-";
  } catch (_error) {
    metaUsername.textContent = "invalid";
    metaRole.textContent = "invalid";
    metaExp.textContent = "invalid";
  }
}

function formatResult(result) {
  return JSON.stringify(result, null, 2);
}

function readErrorMessage(result) {
  if (!result || !result.data) {
    return "Unknown error";
  }

  if (typeof result.data === "string") {
    return result.data;
  }

  return result.data.message || "Unknown error";
}

function writeLog(message) {
  const timestamp = new Date().toLocaleTimeString();
  appLog.textContent += `\n[${timestamp}] ${message}`;
  appLog.scrollTop = appLog.scrollHeight;
}
