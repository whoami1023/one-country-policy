import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "../../src/auth/password.js";

describe("password hashing", () => {
  it("verifies a correct password", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(stored.startsWith("scrypt$16384$8$1$")).toBe(true);
    await expect(verifyPassword("correct horse battery", stored)).resolves.toBe(true);
  });

  it("rejects a wrong password and a malformed hash", async () => {
    const stored = await hashPassword("correct horse battery");
    await expect(verifyPassword("wrong", stored)).resolves.toBe(false);
    await expect(verifyPassword("correct horse battery", "nonsense")).resolves.toBe(false);
  });

  it("produces a different salt per hash", async () => {
    const a = await hashPassword("same");
    const b = await hashPassword("same");
    expect(a).not.toBe(b);
  });
});
