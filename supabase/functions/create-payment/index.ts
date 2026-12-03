import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const flutterwaveSecret = Deno.env.get("FLW_SECRET_KEY");
    const siteUrl = Deno.env.get("SITE_URL");
    if (!supabaseUrl || !serviceRoleKey || !flutterwaveSecret || !siteUrl) {
      throw new Error("Checkout is not fully configured. Contact the store.");
    }

    const body = await request.json();
    const customer = body.customer;
    if (
      typeof customer?.name !== "string" || customer.name.trim().length < 1 ||
      customer.name.length > 120 ||
      typeof customer?.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) ||
      typeof customer?.phone !== "string" || customer.phone.trim().length < 5 ||
      customer.phone.length > 40 ||
      !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 25
    ) {
      return jsonResponse({ error: "Enter valid customer details and choose 1–25 items." }, 400);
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

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data: catalogue, error: catalogueError } = await supabase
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

    const orderItems = catalogue.map((item) => ({
      id: item.id,
      name: item.name || `Unidentified ${item.category.toLowerCase()} item`,
      quantity: quantities.get(item.id)!,
      unit_price: Number(item.price),
    }));
    const amount = Math.round(
      orderItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0) * 100,
    ) / 100;
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) {
      return jsonResponse({ error: "The order amount is invalid." }, 400);
    }

    const reference = `CGA-${crypto.randomUUID()}`;
    const { error: insertError } = await supabase.from("orders").insert({
      reference,
      status: "pending",
      customer_name: customer.name.trim(),
      customer_email: customer.email.trim().toLowerCase(),
      customer_phone: customer.phone.trim(),
      currency: "NGN",
      amount,
      items: orderItems,
    });
    if (insertError) throw new Error("Could not create the order. Please try again.");

    const response = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${flutterwaveSecret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tx_ref: reference,
        amount,
        currency: "NGN",
        redirect_url: `${siteUrl.replace(/\/$/, "")}/`,
        customer: {
          name: customer.name.trim(),
          email: customer.email.trim().toLowerCase(),
          phonenumber: customer.phone.trim(),
        },
        customizations: { title: "Culture Gadgets & Accessories", description: `Order ${reference}` },
      }),
    });
    const payment = await response.json();
    if (!response.ok || payment.status !== "success" || !payment.data?.link) {
      await supabase.from("orders").update({ status: "failed" }).eq("reference", reference);
      console.error("Flutterwave checkout initialization failed.", response.status);
      return jsonResponse({ error: "Payment checkout could not be started. Please try again." }, 502);
    }

    return jsonResponse({ checkoutUrl: payment.data.link, reference });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout could not be started.";
    console.error("Create payment error:", message);
    return jsonResponse({ error: message }, 500);
  }
});
