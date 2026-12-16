const ITERATIONS = 310_000;

export type PinVerifier = {
  version: 1;
  algorithm: "PBKDF2-SHA256";
  iterations: number;
  salt: string;
  hash: string;
};

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

async function hashPin(pin: string, salt: Uint8Array): Promise<Uint8Array> {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Thiết bị cần trình duyệt hỗ trợ mã hóa an toàn (HTTPS/Web Crypto).");
  }
  const material = await crypto.subtle.importKey(
    "raw",
    asArrayBuffer(new TextEncoder().encode(pin)),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: asArrayBuffer(salt), iterations: ITERATIONS, hash: "SHA-256" },
    material,
    256,
  );
  return new Uint8Array(bits);
}

export async function createPinVerifier(pin: string): Promise<PinVerifier> {
  if (!/^\d{6}$/.test(pin)) throw new Error("Mã PIN phải gồm đúng 6 chữ số.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPin(pin, salt);
  return {
    version: 1,
    algorithm: "PBKDF2-SHA256",
    iterations: ITERATIONS,
    salt: toBase64(salt),
    hash: toBase64(hash),
  };
}

export async function verifyPin(pin: string, verifier: PinVerifier): Promise<boolean> {
  if (!/^\d{6}$/.test(pin)) return false;
  if (
    verifier.version !== 1 ||
    verifier.algorithm !== "PBKDF2-SHA256" ||
    verifier.iterations !== ITERATIONS ||
    typeof verifier.salt !== "string" ||
    typeof verifier.hash !== "string"
  ) return false;
  try {
    const actual = await hashPin(pin, fromBase64(verifier.salt));
    const expected = fromBase64(verifier.hash);
    if (actual.length !== expected.length) return false;
    let difference = 0;
    for (let index = 0; index < actual.length; index += 1) {
      difference |= actual[index] ^ expected[index];
    }
    return difference === 0;
  } catch {
    return false;
  }
}
