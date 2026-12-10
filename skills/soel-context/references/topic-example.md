# Payments sandbox

Use when: testing checkout against the payment provider's sandbox, seeing sandbox card declines, or replaying a payment webhook locally

## Sandbox cards

The provider's sandbox declines any amount ending in `.13` with `card_declined`, by design. Fixtures use whole amounts.
source: <the provider's test-card docs URL>

## Webhooks

The sandbox delivers webhooks only to a public HTTPS URL. Run `pnpm tunnel` and register the printed URL in the sandbox dashboard; the URL changes on every run.
invariant: local checkout tests never call the live provider
enforce:   `pnpm test:payments` fails when `PAYMENTS_MODE` is not `sandbox`
