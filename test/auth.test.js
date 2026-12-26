import assert from "node:assert/strict";
import test from "node:test";
import { createAuthToken, verifyAuthToken } from "../dist/auth.js";

const secret = "test-secret-that-is-long-enough-for-hmac";

test("valid admin and operator tokens verify with their claims", () => {
  const admin = createAuthToken({ role: "admin", sub: "admin" }, secret);
  const operator = createAuthToken({
    role: "operator",
    sub: "EMP-1",
    operatorNumber: "EMP-1"
  }, secret);

  assert.equal(verifyAuthToken(admin, secret)?.role, "admin");
  const operatorClaims = verifyAuthToken(operator, secret);
  assert.equal(operatorClaims?.role, "operator");
  if (operatorClaims?.role === "operator") {
    assert.equal(operatorClaims.operatorNumber, "EMP-1");
  }
});

test("expired, altered, and wrong-secret tokens are rejected", () => {
  const expired = createAuthToken({ role: "admin", sub: "admin" }, secret, -1);
  const valid = createAuthToken({ role: "admin", sub: "admin" }, secret);

  assert.equal(verifyAuthToken(expired, secret), undefined);
  assert.equal(verifyAuthToken(`${valid}x`, secret), undefined);
  assert.equal(verifyAuthToken(`${valid}!`, secret), undefined);
  assert.equal(verifyAuthToken(valid, `${secret}-wrong`), undefined);
});
