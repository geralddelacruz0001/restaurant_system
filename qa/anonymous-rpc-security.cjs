const fs = require("fs");

const envFile = fs.existsSync(".env") ? ".env" : ".env.local";
const lines = fs.readFileSync(envFile, "utf8").split(/\r?\n/);

const env = {};

for (const line of lines) {
  const match = line.match(/^\s*([^#=\s]+)\s*=\s*(.*?)\s*$/);
  if (match) {
    env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
  }
}

const baseUrl = env.EXPO_PUBLIC_SUPABASE_URL;

const publicKey =
  env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!baseUrl || !publicKey) {
  throw new Error("Supabase URL or public key missing.");
}

const tests = [
  {
    name: "place_order",
    args: {
      p_customer_name: "",
      p_phone: "",
      p_address: "",
      p_payment_method: "invalid",
      p_delivery_fee: -1,
      p_items: []
    }
  },
  {
    name: "cancel_my_order",
    args: {
      p_order_id: "00000000-0000-0000-0000-000000000000"
    }
  },
  {
    name: "admin_update_order_status",
    args: {
      p_order_id: "00000000-0000-0000-0000-000000000000",
      p_next_status: "invalid"
    }
  },
  {
    name: "manage_inventory_stock",
    args: {
      p_meal_id: 0,
      p_transaction_type: "INVALID",
      p_quantity: 0,
      p_reason: "Anonymous security test"
    }
  }
];

function classify(status, body) {
  const message = String(
    body?.message || body?.error || body?.details || ""
  ).toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    message.includes("permission denied") ||
    message.includes("not authorized") ||
    message.includes("authentication required") ||
    message.includes("must be logged in") ||
    message.includes("auth.uid")
  ) {
    return "PASS - anonymous access blocked";
  }

  if (status === 404) {
    return "INVESTIGATE - RPC endpoint/function not found";
  }

  if (status >= 200 && status < 300) {
    return "FAIL - anonymous RPC returned success";
  }

  if (
    message.includes("customer name") ||
    message.includes("phone") ||
    message.includes("address") ||
    message.includes("invalid") ||
    message.includes("quantity") ||
    message.includes("meal")
  ) {
    return "INVESTIGATE - validation response; inspect auth check order";
  }

  return "INVESTIGATE - unexpected response";
}

(async () => {
  console.log("\n===== ANONYMOUS RPC TEST RESULTS =====");

  for (const test of tests) {
    const endpoint =
      `${baseUrl.replace(/\/$/, "")}/rest/v1/rpc/${test.name}`;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          apikey: publicKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(test.args)
      });

      const raw = await response.text();

      let body;
      try {
        body = raw ? JSON.parse(raw) : {};
      } catch {
        body = { message: raw.slice(0, 500) };
      }

      console.log("\n--------------------------------");
      console.log("RPC:", test.name);
      console.log("HTTP STATUS:", response.status);
      console.log("RESULT:", classify(response.status, body));
      console.log(
        "RESPONSE:",
        JSON.stringify(body).slice(0, 700)
      );

    } catch (error) {
      console.log("\n--------------------------------");
      console.log("RPC:", test.name);
      console.log("NETWORK ERROR:", error.message);
    }
  }

  console.log("\n===== BATCH 12 COMPLETE =====");
})().catch(error => {
  console.error("QA SCRIPT FAILED:", error.message);
  process.exitCode = 1;
});
