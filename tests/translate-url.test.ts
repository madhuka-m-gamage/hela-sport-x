import { test } from "node:test";
import assert from "node:assert/strict";
import { inLang, toOriginal } from "../lib/translate-url.ts";

const page = "https://www.helasportx.lk/directory";

test("a Sinhala address leads back to the same English page", () => {
  const sinhala = inLang(page, "si");
  assert.match(sinhala, /^https:\/\/www-helasportx-lk\.translate\.goog\/directory/);
  assert.equal(toOriginal(sinhala), page);
});

test("login and game pages stay in English", () => {
  for (const path of ["/login", "/play/darts"]) {
    const url = `https://www.helasportx.lk${path}`;
    assert.equal(inLang(url, "ta"), url);
  }
});
