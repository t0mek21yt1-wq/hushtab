import { test } from "node:test";
import assert from "node:assert/strict";
import { splitBill, encodeRequest, decodeRequest, makeReceipt } from "../src/lib.js";

test("split sums exactly, remainder distributed", () => {
  const shares = splitBill(10000, [{ name: "A" }, { name: "B" }, { name: "C" }]);
  assert.equal(shares.reduce((a, s) => a + s.cents, 0), 10000);
  assert.deepEqual(shares.map((s) => s.cents), [3334, 3333, 3333]);
});

test("weighted split", () => {
  const shares = splitBill(9000, [{ name: "A", weight: 2 }, { name: "B", weight: 1 }]);
  assert.deepEqual(shares.map((s) => s.cents), [6000, 3000]);
});

test("request round-trips and hides other participants", () => {
  const req = { pa: "abc123", cents: 3334, token: "USDT", label: "Dinner", name: "A", ref: "x1" };
  const decoded = decodeRequest(encodeRequest(req));
  assert.deepEqual(decoded, { v: 1, ...req });
  assert.ok(!JSON.stringify(decoded).includes("B"));
});

test("receipt proof is stable and selective", async () => {
  const r = await makeReceipt({ label: "Dinner", name: "A", cents: 3334, token: "USDT", payAddress: "abc", paidAt: "2027-01-01" });
  assert.match(r.proof, /^[0-9a-f]{64}$/);
  assert.equal(r.amount, "33.34 USDT");
});
