
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const app = express();

const PORT = process.env.PORT || 4242;
const SECRET_KEY = process.env.PAYMONGO_SECRET_KEY;
const WEBHOOK_SECRET = process.env.PAYMONGO_WEBHOOK_SECRET;
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL;

// TEST MODE ONLY
if (!SECRET_KEY || !SECRET_KEY.startsWith("sk_test_")) {
  console.error(
    "ERROR: A PayMongo TEST secret key (sk_test_) is required."
  );
  process.exit(1);
}

if (
  !PUBLIC_BASE_URL ||
  !PUBLIC_BASE_URL.startsWith("https://")
) {
  console.error(
    "ERROR: PUBLIC_BASE_URL must be a public HTTPS URL."
  );
  process.exit(1);
}

// Temporary storage for development.
// Orders are lost when the server restarts.
const orders = new Map();
const processedEvents = new Set();

app.use(cors());

// Verify webhook signature using the original request body.
function verifyWebhookSignature(req) {
  if (!WEBHOOK_SECRET) {
    console.error("Webhook secret is not configured.");
    return false;
  }

  const signatureHeader =
    req.headers["paymongo-signature"];

  if (!signatureHeader || !Buffer.isBuffer(req.body)) {
    return false;
  }

  const parts = {};

  signatureHeader.split(",").forEach((part) => {
    const [key, value] = part.split("=");
    if (key && value) {
      parts[key.trim()] = value.trim();
    }
  });

  const timestamp = parts.t;
  const receivedSignature = parts.te;

  if (!timestamp || !receivedSignature) {
    return false;
  }

  // Reject old webhook requests.
  const age = Math.abs(
    Math.floor(Date.now() / 1000) - Number(timestamp)
  );

  if (!Number.isFinite(age) || age > 300) {
    return false;
  }

  const signedPayload = Buffer.concat([
    Buffer.from(`${timestamp}.`),
    req.body,
  ]);

  const expectedSignature = crypto
    .createHmac("sha256", WEBHOOK_SECRET)
    .update(signedPayload)
    .digest("hex");

  const received = Buffer.from(receivedSignature);
  const expected = Buffer.from(expectedSignature);

  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(received, expected)
  );
}

// WEBHOOK ROUTE
// Must be registered before express.json().
app.post(
  "/webhooks/paymongo",
  express.raw({ type: "application/json" }),
  (req, res) => {
    try {
      if (!verifyWebhookSignature(req)) {
        return res.status(401).json({
          message: "Invalid webhook signature.",
        });
      }

      const payload = JSON.parse(req.body.toString("utf8"));

      const eventId = payload.data?.id;

      // Support the current event envelope.
      const eventAttributes = payload.data?.attributes;
      const eventType =
        eventAttributes?.type || payload.data?.type;

      const session =
        eventAttributes?.data || payload.data?.data;

      if (eventId && processedEvents.has(eventId)) {
        return res.status(200).json({
          received: true,
          duplicate: true,
        });
      }

      if (
        eventType === "checkout_session.payment.paid" &&
        session?.attributes?.reference_number
      ) {
        const reference =
          session.attributes.reference_number;

        const order = orders.get(reference);

        if (order) {
          order.status = "paid";
          order.paidAt = new Date().toISOString();
          order.checkoutSessionId = session.id;

          orders.set(reference, order);

          console.log("PAYMENT CONFIRMED:", reference);
        }
      }

      if (eventId) {
        processedEvents.add(eventId);
      }

      return res.status(200).json({
        received: true,
      });
    } catch (error) {
      console.error("Webhook error:", error);

      return res.status(400).json({
        message: "Invalid webhook payload.",
      });
    }
  }
);

app.use(express.json());

// HEALTH CHECK
app.get("/", (req, res) => {
  res.json({
    message: "GeraldZone Payment Server",
    mode: "TEST",
    status: "running",
  });
});

// Convert a price such as ₱180 into centavos.
function priceToCentavos(price) {
  const numericPrice = Number(
    String(price).replace(/[^0-9.]/g, "")
  );

  if (
    !Number.isFinite(numericPrice) ||
    numericPrice <= 0
  ) {
    throw new Error("Invalid meal price.");
  }

  return Math.round(numericPrice * 100);
}

// CREATE CHECKOUT SESSION
app.post("/api/checkout", async (req, res) => {
  try {
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Your cart is empty.",
      });
    }

    if (items.length > 20) {
      return res.status(400).json({
        message: "Too many different items.",
      });
    }

    const lineItems = items.map((item) => {
      const name = String(item.name || "").trim();
      const quantity = Number(item.quantity);

      if (
        !name ||
        name.length > 100 ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 20
      ) {
        throw new Error("Invalid cart item.");
      }

      return {
        name,
        amount: priceToCentavos(item.price),
        currency: "PHP",
        quantity,
      };
    });

    const referenceNumber =
      `GZ-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;

    const totalAmount = lineItems.reduce(
      (total, item) =>
        total + item.amount * item.quantity,
      0
    );

    if (totalAmount <= 0 || totalAmount > 100000000) {
      return res.status(400).json({
        message: "Invalid order total.",
      });
    }

    const order = {
      referenceNumber,
      amount: totalAmount,
      currency: "PHP",
      status: "pending",
      items: lineItems,
      createdAt: new Date().toISOString(),
      checkoutSessionId: null,
      paidAt: null,
    };

    orders.set(referenceNumber, order);

    const checkoutPayload = {
      data: {
        attributes: {
          line_items: lineItems,

          // PayMongo hosted checkout payment options.
          payment_method_types: [
            "card",
            "gcash"
          ],

          success_url:
            `${PUBLIC_BASE_URL}/payment/return?reference=${encodeURIComponent(referenceNumber)}`,

          cancel_url:
            `${PUBLIC_BASE_URL}/payment/cancel?reference=${encodeURIComponent(referenceNumber)}`,

          reference_number: referenceNumber,

          metadata: {
            order_reference: referenceNumber,
            application: "GeraldZone",
            environment: "test",
          },
        },
      },
    };

    const authorization =
      Buffer.from(`${SECRET_KEY}:`).toString("base64");

    const response = await fetch(
      "https://api.paymongo.com/v2/checkout_sessions",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${authorization}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(checkoutPayload),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("PayMongo API error:", result);

      orders.delete(referenceNumber);

      return res.status(response.status).json({
        message:
          result.errors?.[0]?.detail ||
          "Unable to create checkout session.",
      });
    }

    const session = result.data;
    const checkoutUrl = session?.attributes?.checkout_url;

    if (!session?.id || !checkoutUrl) {
      orders.delete(referenceNumber);

      return res.status(502).json({
        message: "Invalid PayMongo checkout response.",
      });
    }

    order.checkoutSessionId = session.id;
    orders.set(referenceNumber, order);

    return res.status(201).json({
      message: "Checkout session created.",
      referenceNumber,
      checkoutUrl,
      amount: totalAmount,
      currency: "PHP",
      status: "pending",
      mode: "test",
    });
  } catch (error) {
    console.error("Checkout error:", error);

    return res.status(400).json({
      message: error.message || "Checkout failed.",
    });
  }
});

// CHECK ORDER PAYMENT STATUS
app.get("/api/orders/:reference", (req, res) => {
  const order = orders.get(req.params.reference);

  if (!order) {
    return res.status(404).json({
      message: "Order not found.",
    });
  }

  return res.json({
    referenceNumber: order.referenceNumber,
    amount: order.amount,
    currency: order.currency,
    status: order.status,
    createdAt: order.createdAt,
    paidAt: order.paidAt,
  });
});

// RETURN PAGE
app.get("/payment/return", (req, res) => {
  const reference = String(req.query.reference || "");

  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Zone Payment</title>
      </head>
      <body style="font-family:Arial;text-align:center;padding:40px;background:#080D0B;color:white">
        <h2>Payment submitted</h2>
        <p>Your order reference is:</p>
        <strong>${reference.replace(/[<>&"']/g, "")}</strong>
        <p>Return to Zone to check your payment status.</p>
      </body>
    </html>
  `);
});

// CANCEL PAGE
app.get("/payment/cancel", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Payment Cancelled</title>
      </head>
      <body style="font-family:Arial;text-align:center;padding:40px;background:#080D0B;color:white">
        <h2>Checkout cancelled</h2>
        <p>You can return to Zone and try again.</p>
      </body>
    </html>
  `);
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("--------------------------------");
  console.log("Zone Payment Server");
  console.log(`Port: ${PORT}`);
  console.log("Mode: TEST");
  console.log("--------------------------------");
});
