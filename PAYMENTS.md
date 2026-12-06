# Payment rehearsal — not live commerce

Open **Try payments (test only)** in the sidebar. The default mode is a local demonstration: choose a draft service, accept the test notice, create an order, and simulate success, decline or cancellation. No card details, provider account, network payment request, booking, or delivery is involved. Orders persist in the local private database and belong to the signed-in participant. Keep the private return code to reopen them. Orders do not contain family-history case text.

Draft prices are A$100 per hour for guided help and A$200 per hour for research. Available test examples are 60/90-minute guided sessions and a three-session A$270 bundle, 15/30-minute research lookups, and 5/10-hour research allowances. No coupon discounts, currency conversion, surcharge, deposit, tax calculation, recurring charge or digital product sale is configured. Displayed amounts are full test totals, not approved retail prices.

## Optional Stripe sandbox connection

The adapter is prepared as an optional next step; choosing a provider and connecting an account remain outstanding. Obtain a Stripe **test** secret key from your own Stripe sandbox. Store it privately in the server process environment as `STRIPE_TEST_SECRET_KEY`, then restart the server using the same `FH_DATA_DIR`. Do not paste the key into chat, client JavaScript, a case, source control or a distributable ZIP. Live keys are rejected. Start.ps1 inherits the environment of the shell that launches it.

With that setting, the button opens Stripe-hosted **test** Checkout. Use fictional customer information and Stripe's published test card details only. The server sends the generic service name, AUD price and a random order reference. It does not send family-history notes or a case identifier. Do not put real payment-card details in this app.

When returning from Stripe, open **Check Stripe test payment** on the order. A return URL never marks an order paid. The server retrieves the Checkout Session from Stripe and checks test mode, session ID, order reference, amount, currency and paid/complete status. If the browser session has expired, use the private return code and reopen the payment rehearsal. Retrying interrupted session creation uses the same server order reference as Stripe's idempotency key. Check pending orders before creating a new purchase. This test prototype has no background payment reconciliation or webhook endpoint.

The sandbox adapter has automated tests using simulated provider responses. An actual Stripe sandbox transaction has **not** been performed. Sandbox credentials and network access from the running server are needed for that verification.

References: [Checkout Sessions](https://docs.stripe.com/api/checkout/sessions/create), [retrieve a Session](https://docs.stripe.com/api/checkout/sessions/retrieve), [Stripe testing](https://docs.stripe.com/testing).

## Before any real-payment implementation

This version intentionally cannot accept live keys. A production release requires approved final prices and inclusions, applicable tax handling, service scope and availability, cancellation/refund terms, a merchant account, HTTPS hosting, production authentication and privacy arrangements, secure secret storage, signed webhooks and reconciliation, and refund/dispute handling. Real purchases must be linked to an agreed service or a deliverable; a payment alone cannot reserve an appointment. Customer email receipts, fulfilment, account recovery, order deletion/retention controls and business administration are not implemented by this rehearsal.

PayPal, Square, bank transfer/PayID and Shopify remain information-only previews. No accounts, subscriptions, bookings or live charges have been created.

## Verification

`node --test tests/payments.test.mjs` covers server-owned prices, order ownership, required acknowledgement, duplicate requests, provider timeouts/retries, mismatched payment details, live-key rejection, and simulated outcomes. `node tests/payments.ui.mjs` uses Playwright and installed Edge to check the local demonstration end to end. All test records are fictional and temporary.
