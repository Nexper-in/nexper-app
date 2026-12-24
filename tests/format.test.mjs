import test from "node:test";
import assert from "node:assert/strict";
import { displayName, initials } from "../lib/format.js";

function userWith({ fullName, email } = {}) {
  return {
    email,
    user_metadata: fullName ? { full_name: fullName } : {},
  };
}

test("initials: first + last name, from a Google sign-in", () => {
  assert.equal(initials(userWith({ fullName: "Maqbool N" })), "MN");
});

test("initials: a single name uses its first two letters", () => {
  assert.equal(initials(userWith({ fullName: "Maqbool" })), "MA");
});

test("initials: no name falls back to the email's first letter", () => {
  assert.equal(initials(userWith({ email: "maqboolN2022@gmail.com" })), "M");
});

test("initials: a phone sign-in (no name, no email) falls back to the shop name", () => {
  assert.equal(initials(userWith({}), "Sstar shops"), "SS");
  assert.equal(initials(userWith({}), "Ganesh"), "GA");
});

test("initials: nothing at all (no shop yet either) is blank, not a crash", () => {
  assert.equal(initials(userWith({}), undefined), "");
  assert.equal(initials(null, "Sstar shops"), "");
});

test("displayName: prefers the first name over email or shop", () => {
  assert.equal(displayName(userWith({ fullName: "Maqbool N", email: "m@x.com" }), "Sstar shops"), "Maqbool");
});

test("displayName: falls back to the email's local part, then the shop name", () => {
  assert.equal(displayName(userWith({ email: "maqbool@gmail.com" }), "Sstar shops"), "maqbool");
  assert.equal(displayName(userWith({}), "Sstar shops"), "Sstar shops");
});
