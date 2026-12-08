import { createClient } from "npm:@supabase/supabase-js@2";

const referencePattern = /^CGA-[0-9a-f-]{36}$/i;

Deno.serve(async (request) => {
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const secretHash = Deno.env.get("FLW_SECRET_HASH");
    const flutterwaveSecret = Deno.env.get("FLW_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!secretHash || !flutterwaveSecret || !supabaseUrl || !serviceRoleKey) {
      console.error("Flutterwave webhook is not fully configured.");
      return jsonResponse({ error: "Webhook is not configured." }, 500);
    }

    const providedHash = request.headers.get("verif-hash") || "";
    if (!constantTimeEqual(providedHash, secretHash)) {
      return jsonResponse({ error: "Invalid webhook signature." }, 401);
    }

    const body = await request.json();
    const transactionId = String(body?.data?.id || "");
    const reference = String(body?.data?.tx_ref || "");
    if (body?.event !== "charge.completed" || body?.data?.status !== "successful") {
      return jsonResponse({ received: true, ignored: true });
    }
    if (!/^\d{1,30}$/.test(transactionId) || !referencePattern.test(reference)) {
      return jsonResponse({ error: "Invalid transaction details." }, 400);
    }

    const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: order, error: orderError } = await serviceClient
      .from("orders")
      .select("id,reference,status,amount,currency,checkout_intent_id")
      .eq("reference", reference)
      .maybeSingle();
    if (orderError) throw new Error("Could not find the matching order.");
    if (!order) return jsonResponse({ error: "No order matches this transaction." }, 404);
    if (order.status !== "pending" && order.status !== "paid") {
      return jsonResponse({ received: true, ignored: true });
    }

    const verificationResponse = await fetch(
      `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/verify`,
      { headers: { Authorization: `Bearer ${flutterwaveSecret}` } },
    );
    const verification = await verificationResponse.json();
    const transaction = verification?.data;
    const amountMatches = Number.isFinite(Number(transaction?.amount)) &&
      Math.abs(Number(transaction.amount) - Number(order.amount)) < 0.01;
    if (
      !verificationResponse.ok ||
      verification?.status !== "success" ||
      String(transaction?.id) !== transactionId ||
      transaction?.status !== "successful" ||
      transaction?.tx_ref !== order.reference ||
      transaction?.currency !== order.currency ||
      !amountMatches
    ) {
      return jsonResponse({ error: "Flutterwave transaction verification failed." }, 402);
    }

    if (order.status === "pending") {
      const { data: updatedOrder, error: updateError } = await serviceClient
        .from("orders")
        .update({
          status: "paid",
          flutterwave_transaction_id: transactionId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
      if (updateError) throw new Error("Verified payment could not be recorded.");
      if (!updatedOrder) {
        const { data: currentOrder, error: currentOrderError } = await serviceClient
          .from("orders")
          .select("status")
          .eq("id", order.id)
          .maybeSingle();
        if (currentOrderError || currentOrder?.status !== "paid") {
          throw new Error("Verified payment could not be confirmed as recorded.");
        }
      }
    }

    if (order.checkout_intent_id) {
      const { error: intentError } = await serviceClient
        .from("checkout_intents")
        .update({ status: "paid", updated_at: new Date().toISOString() })
        .eq("id", order.checkout_intent_id);
      if (intentError) throw new Error("Payment was recorded but checkout history could not be updated.");
    }

    return jsonResponse({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook processing failed.";
    console.error("Flutterwave webhook error:", message);
    return jsonResponse({ error: "Webhook processing failed." }, 500);
  }
});

function constantTimeEqual(left: string, right: string) {
  let mismatch = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    mismatch |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return mismatch === 0;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
