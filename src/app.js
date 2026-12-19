import { createUserKeyring, getPayAddressFromKeyring, isValidPayAddress } from "@anomaorg/anoma-app-sdk";
import { splitBill, fmt, encodeRequest, decodeRequest, makeReceipt } from "./lib.js";

const $ = (id) => document.getElementById(id);
const state = { shares: [], paid: new Set(JSON.parse(localStorage.getItem("hushtab-paid") || "[]")) };

// --- Payer view: opened from a private request link (#pay=...) ---
function showPayerView() {
  const m = location.hash.match(/#pay=([A-Za-z0-9_-]+)/);
  if (!m) return false;
  try {
    const req = decodeRequest(m[1]);
    $("organizer").hidden = true;
    $("payer").hidden = false;
    $("payer-title").textContent = req.label || "Your share";
    $("payer-name").textContent = req.name ? `Hi ${req.name} — this link is only yours.` : "This link is only yours.";
    $("payer-amount").textContent = fmt(req.cents, req.token);
    $("payer-pa").textContent = req.pa;
    $("payer-valid").textContent = isValidPayAddress(req.pa)
      ? "✓ Valid AnomaPay Pay Address (checked locally with the Anoma App SDK)"
      : "⚠ This Pay Address does not validate — ask the organizer before paying.";
    $("copy-pa").onclick = () => navigator.clipboard.writeText(req.pa).then(() => ($("copy-pa").textContent = "Copied ✓"));
    return true;
  } catch { return false; }
}

// --- Organizer view ---
function people() {
  return [...document.querySelectorAll(".person")].map((row) => ({
    name: row.querySelector(".p-name").value.trim() || "Friend",
    weight: Number(row.querySelector(".p-weight").value) || 1,
  }));
}

function render() {
  const pa = $("pay-address").value.trim();
  const valid = pa && isValidPayAddress(pa);
  $("pa-status").textContent = !pa ? "" : valid
    ? "✓ Valid AnomaPay Pay Address" : "✗ Not a valid Pay Address yet";
  $("pa-status").className = valid ? "ok" : "bad";

  const total = Math.round(Number($("total").value) * 100);
  const list = $("shares");
  list.innerHTML = "";
  if (!valid || !(total > 0)) { $("hint").hidden = false; return; }
  $("hint").hidden = true;

  state.shares = splitBill(total, people());
  const token = $("token").value, label = $("label").value.trim() || "Group bill";
  state.shares.forEach((s, i) => {
    const ref = `${label}-${s.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const link = `${location.origin}${location.pathname}#pay=${encodeRequest({ pa, cents: s.cents, token, label, name: s.name, ref })}`;
    const li = document.createElement("li");
    li.className = "share" + (state.paid.has(ref) ? " paid" : "");
    li.innerHTML = `<span class="s-name"></span><span class="s-amt">${fmt(s.cents, token)}</span>
      <button data-act="copy">Copy private link</button>
      <button data-act="paid">${state.paid.has(ref) ? "Paid ✓" : "Mark paid"}</button>
      <button data-act="receipt">Receipt</button>`;
    li.querySelector(".s-name").textContent = s.name;
    li.querySelector('[data-act="copy"]').onclick = (e) =>
      navigator.clipboard.writeText(link).then(() => (e.target.textContent = "Copied ✓"));
    li.querySelector('[data-act="paid"]').onclick = () => {
      state.paid.has(ref) ? state.paid.delete(ref) : state.paid.add(ref);
      localStorage.setItem("hushtab-paid", JSON.stringify([...state.paid]));
      render();
    };
    li.querySelector('[data-act="receipt"]').onclick = async () => {
      const receipt = await makeReceipt({ label, name: s.name, cents: s.cents, token, payAddress: pa, paidAt: new Date().toISOString() });
      const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: "application/json" });
      Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `hushtab-receipt-${ref}.json` }).click();
    };
    list.appendChild(li);
  });
  const done = state.shares.filter((s) => state.paid.has(`${label}-${s.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"))).length;
  $("progress").textContent = `${done}/${state.shares.length} settled`;
}

function addPerson(name = "", weight = 1) {
  const row = document.createElement("div");
  row.className = "person";
  row.innerHTML = `<input class="p-name" placeholder="Name" value="${name}">
    <label>×<input class="p-weight" type="number" min="0.1" step="0.5" value="${weight}" title="Share weight"></label>
    <button class="p-del" title="Remove">✕</button>`;
  row.querySelector(".p-del").onclick = () => { row.remove(); render(); };
  row.addEventListener("input", render);
  $("people").appendChild(row);
}

if (!showPayerView()) {
  addPerson("Alex"); addPerson("Sam"); addPerson("Rin");
  $("add-person").onclick = () => { addPerson(); render(); };
  $("demo-pa").onclick = () => {
    // Real SDK keyring, generated locally. Demo only: the keyring is never
    // stored or sent anywhere, so funds sent here would be unrecoverable.
    $("pay-address").value = getPayAddressFromKeyring(createUserKeyring());
    $("demo-note").hidden = false;
    render();
  };
  for (const id of ["pay-address", "total", "token", "label"]) $(id).addEventListener("input", render);
  render();
}
addEventListener("hashchange", () => location.reload());
