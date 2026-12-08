import { authenticateRequest, corsPreflight, jsonResponse } from "../_shared/auth.ts";

const referencePattern = /^CGAI-[0-9a-f-]{36}$/i;

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return corsPreflight();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const identity = await authenticateRequest(request);
    if ("response" in identity) return identity.response;

    const body = await request.json();
    if (typeof body.reference !== "string" || !referencePattern.test(body.reference)) {
      return jsonResponse({ error: "The checkout reference is invalid." }, 400);
    }

    const transitions = {
      notification_sent: {
        from: "awaiting_store_notification",
        to: "awaiting_store_confirmation",
        timestamp: "customer_notified_at",
      },
      availability_confirmed: {
        from: "awaiting_store_confirmation",
        to: "availability_confirmed",
        timestamp: "availability_confirmed_at",
      },
    } as const;
    const transition = transitions[body.action as keyof typeof transitions];
    if (!transition) return jsonResponse({ error: "The requested checkout update is invalid." }, 400);

    const { user, serviceClient } = identity;
    const { data: intent, error: intentError } = await serviceClient
      .from("checkout_intents")
      .select("id,status")
      .eq("reference", body.reference)
      .eq("user_id", user.id)
      .maybeSingle();
    if (intentError) throw new Error("Could not load your checkout request.");
    if (!intent) return jsonResponse({ error: "Checkout request not found." }, 404);
    if (intent.status === transition.to) return jsonResponse({ reference: body.reference, status: intent.status });
    if (intent.status !== transition.from) {
      return jsonResponse({ error: "This checkout request is no longer waiting for that update." }, 409);
    }

    const { data: updated, error: updateError } = await serviceClient
      .from("checkout_intents")
      .update({
        status: transition.to,
        [transition.timestamp]: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", intent.id)
      .eq("status", transition.from)
      .select("status")
      .maybeSingle();
    if (updateError) throw new Error("Could not update your checkout request.");
    if (!updated) return jsonResponse({ error: "This checkout request changed. Refresh and try again." }, 409);

    return jsonResponse({ reference: body.reference, status: updated.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout request could not be updated.";
    console.error("Update checkout intent error:", message);
    return jsonResponse({ error: message }, 500);
  }
});
