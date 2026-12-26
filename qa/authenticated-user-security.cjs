const baseUrl = process.env.GZ_QA_URL;
const apiKey = process.env.GZ_QA_KEY;
const token = process.env.GZ_QA_TOKEN;

if (!baseUrl || !apiKey || !token) {
  throw new Error("Missing QA environment configuration.");
}

const headers = {
  apikey: apiKey,
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json"
};

async function request(path, options = {}) {
  const response = await fetch(
    `${baseUrl.replace(/\/$/, "")}${path}`,
    { ...options, headers: { ...headers, ...options.headers } }
  );

  const raw = await response.text();

  let body;
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    body = { message: raw.slice(0, 500) };
  }

  return { status: response.status, body };
}

function printResult(name, result, expected) {
  const message = String(
    result.body?.message ||
    result.body?.error_description ||
    result.body?.error ||
    ""
  );

  console.log("\n--------------------------------");
  console.log("TEST:", name);
  console.log("HTTP:", result.status);
  console.log("RESPONSE:", JSON.stringify(result.body).slice(0, 600));

  const normalized = message.toLowerCase();

  if (expected === "admin-block") {
    const blocked =
      result.status === 401 ||
      result.status === 403 ||
      String(result.body?.code || "") === "42501" ||
      /admin|super.?admin|permission denied|not authorized|insufficient privilege|access denied|role/i.test(normalized);

    console.log("RESULT:", blocked
      ? "PASS - ordinary user blocked from admin operation"
      : "INVESTIGATE - admin restriction not confirmed");
  } else if (expected === "validation") {
    const rejected =
      result.status >= 400 ||
      result.status === 401 ||
      result.status === 403;

    console.log("RESULT:", rejected
      ? "PASS - invalid order input rejected; no order should be created"
      : "INVESTIGATE - unexpected successful response");
  } else if (expected === "missing-order") {
    const rejected =
      result.status >= 400 ||
      result.status === 401 ||
      result.status === 403;

    console.log("RESULT:", rejected
      ? "PASS - nonexistent order was rejected"
      : "INVESTIGATE - unexpected successful response");
  }
}

(async () => {
  console.log("\n===== CUSTOMER IDENTITY CHECK =====");

  const user = await request("/auth/v1/user");

  if (user.status !== 200 || !user.body?.id) {
    throw new Error("Could not verify authenticated customer identity.");
  }

  const userId = user.body.id;

  console.log("Authenticated user: VERIFIED");
  console.log("User ID:", userId);

  console.log("\n===== OWN ORDERS RLS CHECK =====");

  const orders = await request(
    "/rest/v1/orders?select=id,user_id,status&limit=100"
  );

  if (orders.status === 200 && Array.isArray(orders.body)) {
    const mismatches = orders.body.filter(
      order => order.user_id !== userId
    ).length;

    console.log("HTTP:", orders.status);
    console.log("Visible order count:", orders.body.length);
    console.log("Rows belonging to another user:", mismatches);
    console.log(
      "RESULT:",
      mismatches === 0
        ? "PASS - only own orders visible in this query"
        : "FAIL - another user's order appeared"
    );
  } else {
    console.log("HTTP:", orders.status);
    console.log("RESPONSE:", JSON.stringify(orders.body).slice(0, 500));
    console.log("RESULT: INVESTIGATE - could not verify order visibility");
  }

  console.log("\n===== ADMIN RPC AUTHORIZATION CHECKS =====");

  // Invalid/nonexistent IDs and parameters: no real record is targeted.
  let result = await request("/rest/v1/rpc/admin_update_order_status", {
    method: "POST",
    body: JSON.stringify({
      p_order_id: "00000000-0000-0000-0000-000000000000",
      p_next_status: "invalid"
    })
  });

  printResult("admin_update_order_status", result, "admin-block");

  result = await request("/rest/v1/rpc/manage_inventory_stock", {
    method: "POST",
    body: JSON.stringify({
      p_meal_id: 0,
      p_transaction_type: "INVALID",
      p_quantity: 0,
      p_reason: "Read-only security test"
    })
  });

  printResult("manage_inventory_stock", result, "admin-block");

  console.log("\n===== CUSTOMER RPC VALIDATION CHECKS =====");

  result = await request("/rest/v1/rpc/place_order", {
    method: "POST",
    body: JSON.stringify({
      p_customer_name: "",
      p_phone: "",
      p_address: "",
      p_payment_method: "invalid",
      p_delivery_fee: -1,
      p_items: []
    })
  });

  printResult("place_order with invalid input", result, "validation");

  result = await request("/rest/v1/rpc/cancel_my_order", {
    method: "POST",
    body: JSON.stringify({
      p_order_id: "00000000-0000-0000-0000-000000000000"
    })
  });

  printResult("cancel_my_order with nonexistent ID", result, "missing-order");

  console.log("\n===== BATCH 13 COMPLETE =====");
})().catch(error => {
  console.error("QA SCRIPT FAILED:", error.message);
  process.exitCode = 1;
});
