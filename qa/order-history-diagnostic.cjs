const { chromium } = require("@playwright/test");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const consoleErrors = [];
  const failedRequests = [];
  const orderResponses = [];
  const pageErrors = [];

  page.on("console", message => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  page.on("pageerror", error => {
    pageErrors.push(error.message);
  });

  page.on("requestfailed", request => {
    if (request.url().includes("/rest/v1/")) {
      failedRequests.push({
        method: request.method(),
        url: request.url().split("?")[0],
        error: request.failure()?.errorText
      });
    }
  });

  page.on("response", response => {
    if (response.url().includes("/rest/v1/orders")) {
      orderResponses.push({
        status: response.status(),
        url: response.url().split("?")[0]
      });
    }
  });

  console.log("\n===== ORDER HISTORY DIAGNOSTIC =====");

  await page.goto("http://localhost:8081/order-history", {
    waitUntil: "domcontentloaded",
    timeout: 30000
  });

  console.log("Initial URL:", page.url());

  // Allow enough time for Supabase request and UI state update
  await page.waitForTimeout(8000);

  const result = await page.evaluate(() => ({
    text: document.body?.innerText?.slice(0, 1500) || "",
    loadingElements: [...document.querySelectorAll("*")]
      .filter(el => el.children.length === 0)
      .filter(el => /loading order history/i.test(el.textContent || ""))
      .length
  }));

  console.log("\n===== PAGE RESULT =====");
  console.log("Final URL:", page.url());
  console.log("Visible text:", result.text.replace(/\s+/g, " "));
  console.log("Loading message elements:", result.loadingElements);

  console.log("\n===== ORDERS API RESPONSES =====");
  console.log(JSON.stringify(orderResponses, null, 2));

  console.log("\n===== FAILED SUPABASE REQUESTS =====");
  console.log(JSON.stringify(failedRequests, null, 2));

  console.log("\n===== CONSOLE ERRORS =====");
  console.log(JSON.stringify(consoleErrors, null, 2));

  console.log("\n===== JAVASCRIPT ERRORS =====");
  console.log(JSON.stringify(pageErrors, null, 2));

  await context.close();
  await browser.close();

  console.log("\n===== DIAGNOSTIC COMPLETE =====");
})().catch(error => {
  console.error("DIAGNOSTIC FAILED:", error);
  process.exitCode = 1;
});
