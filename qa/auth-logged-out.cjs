const { chromium } = require("@playwright/test");

const BASE_URL = "http://localhost:8081";

const routes = [
  { name: "Root", path: "/" },
  { name: "Checkout", path: "/checkout" },
  { name: "Order History", path: "/order-history" },
  {
    name: "Order Confirmation",
    path: "/order-confirmation?orderId=edb0bbe8-cf99-47b6-a8a2-7d46046c46f0"
  },
  { name: "Cart", path: "/cart" }
];

(async () => {
  const browser = await chromium.launch({ headless: true });

  // New context: no saved login/session cookies
  const context = await browser.newContext();
  const page = await context.newPage();

  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  console.log("\n===== LOGGED-OUT ROUTE RESULTS =====");

  for (const route of routes) {
    try {
      await page.goto(`${BASE_URL}${route.path}`, {
        waitUntil: "domcontentloaded",
        timeout: 30000
      });

      await page.waitForTimeout(2500);

      const result = await page.evaluate(() => ({
        title: document.title,
        text: document.body?.innerText?.slice(0, 1500) || ""
      }));

      const loginVisible =
        /sign in|log in|login|welcome back/i.test(result.text);

      const orderIdVisible = result.text.includes(
        "edb0bbe8-cf99-47b6-a8a2-7d46046c46f0"
      );

      console.log("\n--------------------------------");
      console.log(`ROUTE: ${route.name}`);
      console.log(`FINAL URL: ${page.url()}`);
      console.log(`LOGIN TEXT DETECTED: ${loginVisible}`);
      console.log(`TARGET ORDER ID VISIBLE: ${orderIdVisible}`);
      console.log(`PAGE TITLE: ${result.title}`);
      console.log("PAGE TEXT:");
      console.log(result.text.replace(/\s+/g, " ").slice(0, 600));

    } catch (error) {
      console.log(`\nROUTE: ${route.name}`);
      console.log(`ERROR: ${error.message}`);
    }
  }

  console.log("\n===== JAVASCRIPT ERRORS =====");

  if (pageErrors.length === 0) {
    console.log("No uncaught JavaScript page errors.");
  } else {
    pageErrors.forEach((error, index) => {
      console.log(`${index + 1}. ${error}`);
    });
  }

  await context.close();
  await browser.close();

  console.log("\n===== TEST COMPLETED =====");
})().catch(error => {
  console.error("QA SCRIPT FAILED:", error);
  process.exitCode = 1;
});
