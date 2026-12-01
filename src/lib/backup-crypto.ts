const ITERATIONS = 310_000;

export type EncryptedBackup = {
  app: "lai-kep-encrypted-backup";
  schemaVersion: 1;
  algorithm: "AES-GCM";
  keyDerivation: "PBKDF2-SHA256";
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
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

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    "raw",
    asArrayBuffer(new TextEncoder().encode(password)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: asArrayBuffer(salt), iterations: ITERATIONS, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptBackup(value: unknown, password: string): Promise<EncryptedBackup> {
  if (password.length < 10) throw new Error("Mật khẩu backup cần ít nhất 10 ký tự.");
  if (!globalThis.crypto?.subtle) throw new Error("Thiết bị cần trình duyệt hỗ trợ mã hóa HTTPS/Web Crypto.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const plaintext = new TextEncoder().encode(JSON.stringify(value));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv: asArrayBuffer(iv) }, key, asArrayBuffer(plaintext));
  return {
    app: "lai-kep-encrypted-backup",
    schemaVersion: 1,
    algorithm: "AES-GCM",
    keyDerivation: "PBKDF2-SHA256",
    iterations: ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encrypted)),
  };
}

export async function decryptBackup(value: unknown, password: string): Promise<unknown> {
  if (!value || typeof value !== "object") throw new Error("Tệp backup mã hóa không hợp lệ.");
  const item = value as Partial<EncryptedBackup>;
  if (
    item.app !== "lai-kep-encrypted-backup" ||
    item.schemaVersion !== 1 ||
    item.algorithm !== "AES-GCM" ||
    item.keyDerivation !== "PBKDF2-SHA256" ||
    item.iterations !== ITERATIONS ||
    typeof item.salt !== "string" ||
    typeof item.iv !== "string" ||
    typeof item.ciphertext !== "string"
  ) {
    throw new Error("Định dạng backup mã hóa không được hỗ trợ.");
  }
  try {
    const salt = fromBase64(item.salt);
    const iv = fromBase64(item.iv);
    const ciphertext = fromBase64(item.ciphertext);
    const key = await deriveKey(password, salt);
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: asArrayBuffer(iv) }, key, asArrayBuffer(ciphertext));
    return JSON.parse(new TextDecoder().decode(plaintext)) as unknown;
  } catch {
    throw new Error("Không giải mã được backup. Kiểm tra mật khẩu hoặc tệp đã bị hỏng.");
  }
}
