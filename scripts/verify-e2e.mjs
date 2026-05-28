/**
 * End-to-end verification via CometChat REST API (runs in Node without browser).
 * Mirrors app logic: create demo users, verify searchability, exchange messages.
 * Run: npm run verify:cometchat
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

const DEMO_USERS = [
  { uid: "cometchat-uid-1", name: "User 1" },
  { uid: "cometchat-uid-2", name: "User 2" },
];

function loadEnv() {
  const raw = readFileSync(resolve(root, ".env"), "utf8");
  const env = {};
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return {
    appId: env.VITE_COMETCHAT_APP_ID,
    region: env.VITE_COMETCHAT_REGION,
    authKey: env.VITE_COMETCHAT_AUTH_KEY,
  };
}

function apiBase(appId, region) {
  return `https://${appId}.api-${region}.cometchat.io/v3`;
}

async function api(path, { appId, region, authKey, method = "GET", body, onBehalfOf }) {
  const headers = {
    apikey: authKey,
    "Content-Type": "application/json",
  };
  if (onBehalfOf) headers.onBehalfOf = onBehalfOf;

  const res = await fetch(`${apiBase(appId, region)}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }

  if (!res.ok) {
    const msg = json?.error?.message ?? json?.message ?? text.slice(0, 200);
    const err = new Error(`${method} ${path} → ${res.status}: ${msg}`);
    err.status = res.status;
    err.body = json;
    throw err;
  }
  return json;
}

function isAlreadyExists(error) {
  const msg = `${error?.body?.error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  return error?.status === 409 || msg.includes("already") || msg.includes("exists");
}

async function ensureDemoUsers(creds) {
  for (const { uid, name } of DEMO_USERS) {
    try {
      await api("/users", {
        ...creds,
        method: "POST",
        body: { uid, name },
      });
      console.log(`  ✓ Created user ${uid}`);
    } catch (error) {
      if (isAlreadyExists(error)) {
        await api(`/users/${uid}`, {
          ...creds,
          method: "PUT",
          body: { name },
        });
        console.log(`  ✓ User ${uid} exists (name updated)`);
      } else {
        throw error;
      }
    }
  }
}

async function assertUserExists(creds, uid) {
  const res = await api(`/users/${uid}`, creds);
  const user = res?.data;
  if (!user?.uid && user?.getUid !== uid) {
    if (user?.uid !== uid) {
      throw new Error(`GET /users/${uid} did not return expected user`);
    }
  }
  console.log(`  ✓ User ${uid} exists (${user.name})`);
}

/** Mirrors UsersRequestBuilder.setUIDs + search used in the React app */
async function assertUserSearchable(creds, viewerUid, targetUid) {
  const res = await api(
    `/users?perPage=30&UIDs=${encodeURIComponent(JSON.stringify([targetUid]))}`,
    { ...creds, onBehalfOf: viewerUid },
  );
  const users = res?.data ?? [];
  const found = users.some((u) => u.uid === targetUid);
  if (!found) {
    throw new Error(
      `${viewerUid} cannot find ${targetUid} via users list (got ${users.length} users)`,
    );
  }
  console.log(`  ✓ ${viewerUid} can find ${targetUid} in user search`);
}

async function sendAndReceive(creds) {
  const testText = `e2e-verify-${Date.now()}`;

  await api("/messages", {
    ...creds,
    method: "POST",
    onBehalfOf: "cometchat-uid-1",
    body: {
      receiver: "cometchat-uid-2",
      receiverType: "user",
      category: "message",
      type: "text",
      data: { text: testText },
    },
  });
  console.log(`  ✓ User 1 sent: "${testText}"`);

  const res = await api(
    `/messages?limit=30&conversationWith=cometchat-uid-1&conversationType=user`,
    { ...creds, onBehalfOf: "cometchat-uid-2" },
  );
  const messages = res?.data ?? [];
  const found = messages.some(
    (m) =>
      m?.data?.text === testText ||
      m?.text === testText ||
      m?.data?.entities?.sender?.entity?.uid === "cometchat-uid-1",
  );

  const textMatch = messages.some((m) => m?.data?.text === testText);
  if (!textMatch) {
    const sample = messages
      .slice(0, 3)
      .map((m) => m?.data?.text ?? "(no text)")
      .join(" | ");
    throw new Error(`User 2 did not receive test message. Recent: ${sample}`);
  }
  console.log(`  ✓ User 2 received message from User 1`);
}

async function main() {
  const creds = loadEnv();
  if (!creds.appId || !creds.region || !creds.authKey) {
    throw new Error("Missing VITE_COMETCHAT_* in .env");
  }

  console.log("\nCometChat E2E verification (REST API)\n");

  console.log("1. Ensuring demo users exist…");
  await ensureDemoUsers(creds);

  console.log("2. Confirming users in dashboard API…");
  for (const { uid } of DEMO_USERS) {
    await assertUserExists(creds, uid);
  }

  console.log("3. Verifying users are searchable (onBehalfOf)…");
  await assertUserSearchable(creds, "cometchat-uid-1", "cometchat-uid-2");
  await assertUserSearchable(creds, "cometchat-uid-2", "cometchat-uid-1");

  console.log("4. Verifying messaging…");
  await sendAndReceive(creds);

  console.log(
    "\n✅ All checks passed — demo users exist, are searchable, and can message.\n",
  );
}

main().catch((err) => {
  console.error("\n❌ Verification failed:\n", err.message);
  if (err.body) console.error(JSON.stringify(err.body, null, 2));
  process.exit(1);
});
