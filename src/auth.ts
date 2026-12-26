import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type AuthClaims =
  | { role: "admin"; sub: string; exp: number }
  | { role: "operator"; sub: string; operatorNumber: string; exp: number };

type NewAuthClaims =
  | { role: "admin"; sub: string }
  | { role: "operator"; sub: string; operatorNumber: string };

export function createAuthToken(
  claims: NewAuthClaims,
  secret: string,
  lifetimeSeconds = 8 * 60 * 60
): string {
  const payload = Buffer.from(JSON.stringify({
    ...claims,
    exp: Math.floor(Date.now() / 1000) + lifetimeSeconds
  })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAuthToken(token: string, secret: string): AuthClaims | undefined {
  const [payload, signature, extra] = token.split(".");
  if (
    !payload ||
    !signature ||
    extra !== undefined ||
    !/^[A-Za-z0-9_-]+$/.test(payload) ||
    !/^[A-Za-z0-9_-]+$/.test(signature)
  ) {
    return undefined;
  }

  const expected = createHmac("sha256", secret).update(payload).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return undefined;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return undefined;
  }

  try {
    const value: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!value || typeof value !== "object") return undefined;
    const claims = value as Record<string, unknown>;
    if (
      typeof claims.sub !== "string" ||
      typeof claims.exp !== "number" ||
      !Number.isInteger(claims.exp) ||
      claims.exp <= Math.floor(Date.now() / 1000)
    ) {
      return undefined;
    }

    if (claims.role === "admin") {
      return { role: "admin", sub: claims.sub, exp: claims.exp };
    }
    if (
      claims.role === "operator" &&
      typeof claims.operatorNumber === "string" &&
      claims.operatorNumber.length > 0
    ) {
      return {
        role: "operator",
        sub: claims.sub,
        operatorNumber: claims.operatorNumber,
        exp: claims.exp
      };
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function constantTimeEqual(left: string, right: string): boolean {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}
