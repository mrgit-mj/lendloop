// HMAC-SHA256 as hex over "<timestamp>.<body>". The timestamp is signed too, so
// the receiver can refuse old calls.
const MAX_AGE_MS = 5 * 60_000;

async function importKey(secret: string, usage: "sign" | "verify") {
  return await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage],
  );
}

export async function sign(secret: string, timestamp: string, body: string) {
  const signature = await crypto.subtle.sign(
    "HMAC",
    await importKey(secret, "sign"),
    new TextEncoder().encode(`${timestamp}.${body}`),
  );
  return Array.from(new Uint8Array(signature), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function verify(
  secret: string,
  timestamp: string,
  body: string,
  signature: string,
) {
  const age = Math.abs(Date.now() - Number(timestamp));
  if (!timestamp || !(age < MAX_AGE_MS)) return false;
  if (!/^[0-9a-f]{64}$/.test(signature)) return false;
  const bytes = Uint8Array.from(signature.match(/../g)!, (hex) =>
    parseInt(hex, 16),
  );
  // Compares in constant time.
  return await crypto.subtle.verify(
    "HMAC",
    await importKey(secret, "verify"),
    bytes,
    new TextEncoder().encode(`${timestamp}.${body}`),
  );
}
