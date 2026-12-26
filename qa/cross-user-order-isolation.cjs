const base = process.env.GZ_QA_URL.replace(/\/$/, "");
const headers = {
  apikey: process.env.GZ_QA_KEY,
  Authorization: `Bearer ${process.env.GZ_QA_TOKEN}`
};

const orderId = "397b2284-fdeb-4049-8cc7-16faccdd917e";

async function test(label, path) {
  const response = await fetch(base + path, { headers });
  const raw = await response.text();

  let body;
  try { body = raw ? JSON.parse(raw) : null; }
  catch { body = raw; }

  console.log("\nTEST:", label);
  console.log("HTTP:", response.status);

  if (response.status === 200 && Array.isArray(body) && body.length === 0) {
    console.log("RESULT: PASS - no foreign records returned");
  } else if (response.status === 200 && Array.isArray(body) && body.length > 0) {
    console.log("RESULT: FAIL - foreign records were returned");
    console.log("Returned row count:", body.length);
  } else {
    console.log("RESULT: INVESTIGATE - unexpected response");
    console.log("RESPONSE:", JSON.stringify(body).slice(0, 400));
  }
}

(async () => {
  console.log("===== BATCH 14: CROSS-USER ORDER ISOLATION =====");

  await test(
    "Read another customer's order",
    `/rest/v1/orders?id=eq.${orderId}&select=id,status`
  );

  await test(
    "Read another customer's order items",
    `/rest/v1/order_items?order_id=eq.${orderId}&select=id,order_id,quantity`
  );

  console.log("\n===== BATCH 14 COMPLETE =====");
})().catch(error => {
  console.error("TEST ERROR:", error.message);
  process.exitCode = 1;
});
