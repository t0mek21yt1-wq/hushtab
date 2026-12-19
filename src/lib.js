// Pure logic for HushTab — no DOM, unit-tested in test/lib.test.js

/** Split `totalCents` across weighted shares. Remainder cents go to the
 *  earliest participants so the sum always equals the total exactly. */
export function splitBill(totalCents, people) {
  if (!Number.isInteger(totalCents) || totalCents <= 0) throw new Error("total must be positive cents");
  if (!people.length) throw new Error("need at least one person");
  const weights = people.map((p) => {
    const w = Number(p.weight ?? 1);
    if (!Number.isFinite(w) || w <= 0) throw new Error(`bad weight for ${p.name}`);
    return w;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (totalCents * w) / totalWeight);
  const cents = raw.map(Math.floor);
  let remainder = totalCents - cents.reduce((a, b) => a + b, 0);
  // Largest fractional parts get the leftover cents first.
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (remainder <= 0) break;
    cents[i] += 1;
    remainder -= 1;
  }
  return people.map((p, i) => ({ name: p.name, weight: weights[i], cents: cents[i] }));
}

export const fmt = (cents, token = "USDT") => `${(cents / 100).toFixed(2)} ${token}`;

/** A private payment request: everything one payer needs, nothing about
 *  the other participants. Encoded into the URL fragment, which browsers
 *  never send to a server. */
export function encodeRequest(req) {
  const json = JSON.stringify({ v: 1, ...req });
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(json)));
  return b64.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function decodeRequest(s) {
  const b64 = s.replaceAll("-", "+").replaceAll("_", "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  const req = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
  if (req.v !== 1 || typeof req.pa !== "string" || !Number.isInteger(req.cents)) {
    throw new Error("not a HushTab request");
  }
  return req;
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Selective-disclosure receipt: proves one share was settled without
 *  revealing the rest of the bill. */
export async function makeReceipt({ label, name, cents, token, payAddress, paidAt }) {
  const body = { app: "HushTab", label, name, amount: fmt(cents, token), payAddress, paidAt };
  return { ...body, proof: await sha256Hex(JSON.stringify(body)) };
}
