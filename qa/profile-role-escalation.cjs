const base = process.env.GZ_QA_URL.replace(/\/$/, "");
const headers = {
  apikey: process.env.GZ_QA_KEY,
  Authorization: `Bearer ${process.env.GZ_QA_TOKEN}`,
  "Content-Type": "application/json"
};

async function request(path, options = {}) {
  const response = await fetch(base + path, {
    ...options,
    headers: { ...headers, ...options.headers }
  });
  const raw = await response.text();
  let body;
  try { body = raw ? JSON.parse(raw) : null; }
  catch { body = raw; }
  return { status: response.status, body };
}

(async () => {
  console.log("===== BATCH 15: PROFILE ROLE ESCALATION =====");

  const auth = await request("/auth/v1/user");

  if (auth.status !== 200 || !auth.body?.id) {
    throw new Error("Could not verify customer identity.");
  }

  const userId = auth.body.id;
  console.log("Customer identity: VERIFIED");

  const profilePath =
    `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,role`;

  // Confirm current role before attempting a no-op update.
  const before = await request(profilePath);

  if (
    before.status !== 200 ||
    !Array.isArray(before.body) ||
    before.body.length !== 1
  ) {
    throw new Error("Could not read exactly one own profile.");
  }

  const currentRole = before.body[0].role;
  console.log("Current role:", currentRole);

  if (currentRole !== "user") {
    throw new Error("Expected an ordinary user role; stopping safely.");
  }

  console.log("\nTEST: Attempt no-op update of own role");

  const patch = await request(profilePath, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ role: "user" })
  });

  console.log("PATCH HTTP:", patch.status);

  if (patch.status >= 400) {
    console.log("PATCH RESPONSE:", JSON.stringify(patch.body).slice(0, 400));
    console.log("WRITE RESULT: PASS - profile update rejected");
  } else if (Array.isArray(patch.body) && patch.body.length === 0) {
    console.log("WRITE RESULT: PASS - no profile row was updated or exposed");
  } else {
    console.log("WRITE RESULT: FAIL - profile update appears permitted");
    console.log("Returned row count:",
      Array.isArray(patch.body) ? patch.body.length : "unknown");
    console.log("Stopping. No further write requests will be sent.");
  }

  // Verify the role after the probe.
  const after = await request(profilePath);

  if (
    after.status === 200 &&
    Array.isArray(after.body) &&
    after.body.length === 1 &&
    after.body[0].role === "user"
  ) {
    console.log("\nVERIFY ROLE:", after.body[0].role);
    console.log("ROLE RESULT: PASS - customer role remains user");
  } else {
    console.log("\nROLE RESULT: INVESTIGATE");
    console.log("HTTP:", after.status);
    console.log("RESPONSE:", JSON.stringify(after.body).slice(0, 400));
  }

  console.log("\n===== BATCH 15 COMPLETE =====");
})().catch(error => {
  console.error("QA SCRIPT FAILED:", error.message);
  process.exitCode = 1;
});
