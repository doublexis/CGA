import { authenticateRequest, corsPreflight, jsonResponse, type ServiceClient } from "../_shared/auth.ts";

const maximumOrderAmount = 100_000_000;

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return corsPreflight();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  let serviceClient: ServiceClient | null = null;
  let orderReference = "";
  try {
    const identity = await authenticateRequest(request);
    if ("response" in identity) return identity.response;
    const { user, serviceClient: authenticatedServiceClient } = identity;
    serviceClient = authenticatedServiceClient;
    if (!user.email) return jsonResponse({ error: "A confirmed account email is required to pay." }, 403);

    const body = await request.json();
    const customer = body?.customer;
    if (
      typeof customer?.name !== "string" || customer.name.trim().length < 1 ||
      customer.name.length > 120 ||
      typeof customer?.phone !== "string" || customer.phone.trim().length < 5 ||
      customer.phone.length > 40 ||
      typeof customer?.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim()) ||
      customer.email.trim().toLowerCase() !== user.email.toLowerCase() ||
      customer.email.length > 254 ||
      typeof customer?.city !== "string" || customer.city.trim().length < 2 ||
      customer.city.length > 100 ||
      typeof customer?.address !== "string" || customer.address.trim().length < 5 ||
      customer.address.length > 300 ||
      (customer.note !== undefined && typeof customer.note !== "string") ||
      (typeof customer.note === "string" && customer.note.length > 500) ||
      !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 25
    ) {
      return jsonResponse({ error: "Enter valid contact and delivery details, then choose 1–25 items." }, 400);
    }

    const quantities = new Map<string, number>();
    for (const item of body.items) {
      if (
        typeof item?.id !== "string" || item.id.length > 80 ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20
      ) {
        return jsonResponse({ error: "One or more cart items are invalid." }, 400);
      }
      quantities.set(item.id, (quantities.get(item.id) || 0) + item.quantity);
    }
    if ([...quantities.values()].some((quantity) => quantity > 20)) {
      return jsonResponse({ error: "An item quantity cannot exceed 20." }, 400);
    }

    const { data: catalogue, error: catalogueError } = await serviceClient
      .from("products")
      .select("id,name,category,price,currency,stock_quantity")
      .eq("active", true)
      .in("id", [...quantities.keys()]);
    if (catalogueError) throw new Error("Could not verify the selected products.");
    if (!catalogue || catalogue.length !== quantities.size) {
      return jsonResponse({ error: "One or more selected products are unavailable." }, 400);
    }
    if (catalogue.some((product) => product.price === null || Number(product.price) <= 0)) {
      return jsonResponse({ error: "A price is not available for every selected item yet." }, 409);
    }
    const unavailable = catalogue.find((product) =>
      product.stock_quantity !== null &&
      Number(product.stock_quantity) < quantities.get(product.id)!
    );
    if (unavailable) {
      return jsonResponse({ error: "Availability could not be confirmed for one or more selected items." }, 409);
    }

    const items = catalogue.map((product) => ({
      id: product.id,
      name: product.name || `Unidentified ${product.category.toLowerCase()} item`,
      quantity: quantities.get(product.id)!,
      unit_price: Number(product.price),
    }));
    const amount = Math.round(
      items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0) * 100,
    ) / 100;
    const submittedAmount = Number(body.amount);
    if (
      !Number.isFinite(amount) || amount <= 0 || amount > maximumOrderAmount ||
      !Number.isFinite(submittedAmount) || Math.abs(submittedAmount - amount) >= 0.01
    ) {
      return jsonResponse({ error: "The cart total changed. Refresh your cart and try again." }, 409);
    }

    const flutterwaveSecret = Deno.env.get("FLW_SECRET_KEY");
    const siteUrl = Deno.env.get("SITE_URL");
    if (!flutterwaveSecret || !siteUrl) {
      throw new Error("Checkout is not fully configured. Contact the store.");
    }
    let redirectUrl: string;
    try {
      redirectUrl = new URL("/payment-success", siteUrl).toString();
    } catch {
      throw new Error("The storefront URL is not configured correctly.");
    }

    orderReference = `CGA-${crypto.randomUUID()}`;
    const orderValues = {
      reference: orderReference,
      user_id: user.id,
      status: "pending",
      customer_name: customer.name.trim(),
      customer_email: user.email,
      customer_phone: customer.phone.trim(),
      delivery_city: customer.city.trim(),
      delivery_address: customer.address.trim(),
      delivery_note: typeof customer.note === "string" ? customer.note.trim() : null,
      currency: "NGN",
      amount,
      items,
    };
    const { error: orderError } = await serviceClient.from("orders").insert(orderValues);
    if (orderError) throw new Error("Could not prepare your order. Please try again.");

    const response = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${flutterwaveSecret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tx_ref: orderReference,
        amount,
        currency: "NGN",
        payment_options: "card, banktransfer, ussd, opay",
        redirect_url: redirectUrl,
        customer: {
          name: customer.name.trim(),
          email: user.email,
          phonenumber: customer.phone.trim(),
        },
        meta: {
          order_reference: orderReference,
          user_id: user.id,
          items: items.map((item) => `${item.id}:${item.quantity}`).join(","),
        },
        customizations: {
          title: "Culture Gadgets & Accessories",
          description: `Order ${orderReference}`,
        },
      }),
    });
    const payment = await response.json();
    if (!response.ok || payment.status !== "success" || !payment.data?.link) {
      await releasePaymentAttempt(serviceClient, orderReference);
      console.error("Flutterwave checkout initialization failed.", response.status);
      return jsonResponse({ error: "Payment checkout could not be started. Please try again." }, 502);
    }

    return jsonResponse({ link: payment.data.link, reference: orderReference, amount, items });
  } catch (error) {
    if (serviceClient && orderReference) {
      await releasePaymentAttempt(serviceClient, orderReference);
    }
    const message = error instanceof Error ? error.message : "Checkout could not be started.";
    console.error("Create Flutterwave link error:", message);
    return jsonResponse({ error: message }, 500);
  }
});

async function releasePaymentAttempt(serviceClient: ServiceClient, orderReference: string) {
  const { error } = await serviceClient
    .from("orders")
    .update({ status: "failed", updated_at: new Date().toISOString() })
    .eq("reference", orderReference)
    .eq("status", "pending");
  if (error) console.error("Could not mark the failed payment attempt.", error.message);
}
