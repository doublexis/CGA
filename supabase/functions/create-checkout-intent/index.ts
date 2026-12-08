import { authenticateRequest, corsPreflight, jsonResponse } from "../_shared/auth.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return corsPreflight();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const identity = await authenticateRequest(request);
    if ("response" in identity) return identity.response;

    const body = await request.json();
    const customer = body.customer;
    if (
      typeof customer?.name !== "string" || customer.name.trim().length < 1 ||
      customer.name.length > 120 ||
      typeof customer?.phone !== "string" || customer.phone.trim().length < 5 ||
      customer.phone.length > 40 ||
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

    const { user, serviceClient } = identity;
    const { data: catalogue, error: catalogueError } = await serviceClient
      .from("products")
      .select("id,name,category,price,currency")
      .eq("active", true)
      .in("id", [...quantities.keys()]);
    if (catalogueError) throw new Error("Could not verify the selected products.");
    if (!catalogue || catalogue.length !== quantities.size) {
      return jsonResponse({ error: "One or more selected products are unavailable." }, 400);
    }
    if (catalogue.some((item) => item.price === null || Number(item.price) <= 0)) {
      return jsonResponse({ error: "A price is not available for every selected item yet." }, 409);
    }

    const items = catalogue.map((item) => ({
      id: item.id,
      name: item.name || `Unidentified ${item.category.toLowerCase()} item`,
      quantity: quantities.get(item.id)!,
      unit_price: Number(item.price),
    }));
    const amount = Math.round(
      items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0) * 100,
    ) / 100;
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) {
      return jsonResponse({ error: "The order amount is invalid." }, 400);
    }

    const reference = `CGAI-${crypto.randomUUID()}`;
    const { error: insertError } = await serviceClient.from("checkout_intents").insert({
      reference,
      user_id: user.id,
      status: "awaiting_store_notification",
      customer_name: customer.name.trim(),
      customer_email: user.email,
      customer_phone: customer.phone.trim(),
      delivery_city: customer.city.trim(),
      delivery_address: customer.address.trim(),
      delivery_note: typeof customer.note === "string" ? customer.note.trim() : null,
      currency: "NGN",
      amount,
      items,
    });
    if (insertError) throw new Error("Could not save your checkout request. Please try again.");

    return jsonResponse({
      reference,
      amount,
      items,
      customer: {
        name: customer.name.trim(),
        email: user.email,
        phone: customer.phone.trim(),
        city: customer.city.trim(),
        address: customer.address.trim(),
        note: typeof customer.note === "string" ? customer.note.trim() : "",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout request could not be saved.";
    console.error("Create checkout intent error:", message);
    return jsonResponse({ error: message }, 500);
  }
});
