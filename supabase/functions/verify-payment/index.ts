import { createClient } from "npm:@supabase/supabase-js@2";
import { corsPreflight, jsonResponse } from "../_shared/auth.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return corsPreflight();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const flutterwaveSecret = Deno.env.get("FLW_SECRET_KEY");
    if (!flutterwaveSecret) throw new Error("Payment verification is not configured. Contact the store.");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) throw new Error("Payment verification is not configured.");

    const body = await request.json();
    const transactionId = String(body.transactionId || "");
    const reference = String(body.reference || "");
    if (!/^\d{1,30}$/.test(transactionId) || !/^CGA-[0-9a-f-]{36}$/i.test(reference)) {
      return jsonResponse({ error: "The payment reference is invalid." }, 400);
    }

    const serviceClient = createClient(supabaseUrl, serviceRoleKey);
    let userId: string | null = null;
    const token = request.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (token) {
      const authClient = createClient(supabaseUrl, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data, error } = await authClient.auth.getUser(token);
      if (error || !data.user) return jsonResponse({ error: "Your session has expired. Sign in again or use the payment reference." }, 401);
      userId = data.user.id;
    }

    let orderQuery = serviceClient
      .from("orders")
      .select("id,reference,status,amount,currency,items,customer_name,customer_email,customer_phone,delivery_city,delivery_address,delivery_note,checkout_intent_id,created_at,user_id")
      .eq("reference", reference);
    if (userId) orderQuery = orderQuery.or(`user_id.eq.${userId},user_id.is.null`);
    const { data: order, error: orderError } = await orderQuery.maybeSingle();
    if (orderError) throw new Error("Could not find the order.");
    if (!order) return jsonResponse({ error: "No order matches this account and payment reference." }, 404);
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
    if (transaction?.status === "pending") {
      return jsonResponse({ paid: false, pending: true, reference, message: "Payment is still pending. Refresh after Flutterwave confirms it." }, 202);
    }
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
      const { data: updatedOrder, error: updateError } = await serviceClient
        .from("orders")
        .update({
          status: "paid",
          flutterwave_transaction_id: transactionId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id)
        .eq("status", "pending")
        .select("status")
        .maybeSingle();
      if (updateError) throw new Error("Payment was verified but the order status could not be updated.");
      if (updatedOrder?.status !== "paid") {
        const { data: currentOrder, error: currentOrderError } = await serviceClient
          .from("orders")
          .select("status")
          .eq("id", order.id)
          .maybeSingle();
        if (currentOrderError || currentOrder?.status !== "paid") {
          throw new Error("Payment was verified but the order status could not be confirmed.");
        }
      }
    }

    if (order.checkout_intent_id) {
      const { error: intentError } = await serviceClient
        .from("checkout_intents")
        .update({ status: "paid", updated_at: new Date().toISOString() })
        .eq("id", order.checkout_intent_id);
      if (intentError) throw new Error("Payment is verified but the checkout history could not be updated.");
    }

    return jsonResponse({
      paid: true,
      reference: order.reference,
      transactionId,
      amount: Number(order.amount),
      paidAt: transaction.created_at || order.created_at,
      items: order.items,
      customer: {
        name: order.customer_name,
        email: order.customer_email,
        phone: order.customer_phone,
        city: order.delivery_city,
        address: order.delivery_address,
        note: order.delivery_note,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Payment could not be verified.";
    console.error("Verify payment error:", message);
    return jsonResponse({ error: message }, 500);
  }
});
