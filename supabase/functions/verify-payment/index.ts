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
    if (!supabaseUrl || !serviceRoleKey || !flutterwaveSecret) {
      throw new Error("Payment verification is not configured. Contact the store.");
    }

    const body = await request.json();
    const transactionId = String(body.transactionId || "");
    const reference = String(body.reference || "");
    if (!/^\d{1,30}$/.test(transactionId) || !/^CGA-[0-9a-f-]{36}$/i.test(reference)) {
      return jsonResponse({ error: "The payment reference is invalid." }, 400);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("reference,status,amount,currency,items")
      .eq("reference", reference)
      .maybeSingle();
    if (orderError) throw new Error("Could not find the order.");
    if (!order) return jsonResponse({ error: "No order matches this payment reference." }, 404);
    if (order.status !== "pending" && order.status !== "paid") {
      return jsonResponse({ error: "This order is not awaiting payment." }, 409);
    }

    const response = await fetch(
      `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/verify`,
      { headers: { Authorization: `Bearer ${flutterwaveSecret}` } },
    );
    const verification = await response.json();
    const transaction = verification.data;
    const amountMatches = transaction &&
      Math.abs(Number(transaction.amount) - Number(order.amount)) < 0.01;
    if (
      !response.ok ||
      verification.status !== "success" ||
      transaction?.status !== "successful" ||
      transaction?.tx_ref !== order.reference ||
      transaction?.currency !== order.currency ||
      !amountMatches
    ) {
      return jsonResponse({ error: "Payment is not confirmed. If you were charged, contact the store." }, 402);
    }

    if (order.status !== "paid") {
      const { data: updatedOrder, error: updateError } = await supabase
        .from("orders")
        .update({
          status: "paid",
          flutterwave_transaction_id: transactionId,
          updated_at: new Date().toISOString(),
        })
        .eq("reference", reference)
        .eq("status", "pending")
        .select("status")
        .maybeSingle();
      if (updateError) throw new Error("Payment was verified but the order status could not be updated.");
      if (updatedOrder?.status !== "paid") {
        const { data: currentOrder, error: currentOrderError } = await supabase
          .from("orders")
          .select("status")
          .eq("reference", reference)
          .maybeSingle();
        if (currentOrderError || currentOrder?.status !== "paid") {
          throw new Error("Payment was verified but the order status could not be confirmed.");
        }
      }
    }

    return jsonResponse({ paid: true, reference: order.reference, items: order.items });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Payment could not be verified.";
    console.error("Verify payment error:", message);
    return jsonResponse({ error: message }, 500);
  }
});
