# HushTab — split the bill, not your privacy

Private group bills on BNB Chain, settled shielded with **AnomaPay**.
Built for the BNB Chain Privacy Hackathon, **AnomaPay track** ("Onchain Privacy Made Easy", $10,000 pool).

## The problem
Splitting a bill onchain today means broadcasting everyone's share, wallet,
and social graph to the whole internet, forever. A dinner tab shouldn't be a
public ledger entry.

## How it works
1. The organizer enters the total, the people (weighted shares supported),
   and their AnomaPay **Pay Address** — validated locally in the browser with
   the real `@anomaorg/anoma-app-sdk` (`isValidPayAddress`), never uploaded.
2. HushTab splits the bill to the exact cent and mints **one private link per
   person**. Each link carries only that person's share, encoded in the URL
   fragment — which browsers never send to a server.
3. The payer opens their link, sees only their own amount, copies the Pay
   Address, and settles shielded in AnomaPay on BNB Chain (USDT/USDC).
4. The organizer tracks settlement locally and can export a
   **selective-disclosure receipt** (JSON + SHA-256 proof) that proves one
   share was paid without revealing the rest of the bill.

No wallet needed to try it: the demo button generates a real Pay Address
in-browser via the SDK (`createUserKeyring` + `getPayAddressFromKeyring`).
Demo keys are discarded — never send real funds to a demo address.

## Privacy model (honest version)
**Private:** who paid whom and how much (shielded AnomaPay transfer);
everyone else's share; the Pay Address validation (client-side only).
**Still public:** shielding/unshielding at the pool edge (amount + wallet);
the total shielded pool size; anything a user chooses to share, like a receipt.

## Run it
```bash
npm install
npm run build   # esbuild -> site/app.bundle.js
npm test        # 4 unit tests: split math, request links, receipts
npx serve site  # or any static host; site/ is self-contained
```

## Stack
Vanilla JS + `@anomaorg/anoma-app-sdk` 2.0.1, bundled with esbuild.
No backend, no database, no tracking. `src/lib.js` is pure logic and unit-tested.

## Roadmap
- Deep-link into AnomaPay with amount prefilled (when the app supports it)
- Recurring tabs (rent, subscriptions) with per-period private links
- Group treasuries / creator payouts on the same request-link primitive
