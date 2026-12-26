const { test } = require("@playwright/test");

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

test("GeraldZone logged-out route audit", async ({ browser }) => {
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

      await page.waitForTimeout(2000);

      const result = await page.evaluate(() => ({
        title: document.title,
        text: document.body?.innerText?.slice(0, 1200) || ""
      }));

      const loginVisible =
        /sign in|log in|login|welcome back/i.test(result.text);

      const targetOrderIdVisible =
        result.text.includes(
          "edb0bbe8-cf99-47b6-a8a2-7d46046c46f0"
        );

      console.log("\n--------------------------------");
      console.log(`ROUTE: ${route.name}`);
      console.log(`URL: ${page.url()}`);
      console.log(`TITLE: ${result.title}`);
      console.log(`LOGIN TEXT DETECTED: ${loginVisible}`);
      console.log(`TARGET ORDER ID IN PAGE: ${targetOrderIdVisible}`);
      console.log("VISIBLE TEXT:");
      console.log(result.text.replace(/\s+/g, " ").slice(0, 500));

    } catch (error) {
      console.log(`\nROUTE: ${route.name}`);
      console.log(`NAVIGATION ERROR: ${error.message}`);
    }
  }

  console.log("\n===== JAVASCRIPT PAGE ERRORS =====");

  if (pageErrors.length === 0) {
    console.log("No uncaught page errors detected.");
  } else {
    pageErrors.forEach((error, index) => {
      console.log(`${index + 1}. ${error}`);
    });
  }

  await context.close();
});
