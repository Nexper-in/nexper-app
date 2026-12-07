import test from "node:test";
import assert from "node:assert/strict";
import { normalizePhone } from "../lib/phoneAuth.js";

test("normalizePhone: a 10-digit Indian number defaults to +91", () => {
  assert.equal(normalizePhone("9876543210"), "+919876543210");
  assert.equal(normalizePhone("98765 43210"), "+919876543210");
  assert.equal(normalizePhone("98765-43210"), "+919876543210");
});

test("normalizePhone: an already-international number passes through", () => {
  assert.equal(normalizePhone("+919876543210"), "+919876543210");
  assert.equal(normalizePhone("+14155551234"), "+14155551234");
});

test("normalizePhone: rejects things that aren't phone numbers", () => {
  assert.equal(normalizePhone(""), null);
  assert.equal(normalizePhone("12345"), null);
  assert.equal(normalizePhone("abcdefghij"), null);
  assert.equal(normalizePhone("98765432100000"), null);
  assert.equal(normalizePhone(undefined), null);
});
