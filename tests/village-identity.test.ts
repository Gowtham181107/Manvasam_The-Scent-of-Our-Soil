import assert from "node:assert/strict";
import test from "node:test";

import {
  ACCENT_STYLES,
  VILLAGE_IDENTITY,
  identityForVillage,
} from "../features/villages/village-identity";
import { IMAGERY } from "../lib/media/imagery";

const PILOT_SLUGS = ["kalrayan-hills", "sitheri-hills", "raghunathapuram"];

test("every pilot village has an identity entry", () => {
  for (const slug of PILOT_SLUGS) {
    assert.ok(VILLAGE_IDENTITY[slug], `missing identity for ${slug}`);
  }
});

test("an unknown slug falls back to a real identity instead of throwing", () => {
  const fallback = identityForVillage("not-a-pilot-village");
  assert.equal(fallback, VILLAGE_IDENTITY["kalrayan-hills"]);
});

test("each village carries a distinct accent and its own emphasis", () => {
  const accents = PILOT_SLUGS.map((slug) => identityForVillage(slug).accent);
  assert.equal(new Set(accents).size, accents.length, "accents are not distinct");

  const emphases = PILOT_SLUGS.map((slug) => identityForVillage(slug).emphasis.en);
  assert.equal(new Set(emphases).size, emphases.length, "emphasis copy is repeated");

  for (const slug of PILOT_SLUGS) {
    const identity = identityForVillage(slug);
    assert.ok(ACCENT_STYLES[identity.accent], `no accent styles for ${identity.accent}`);
  }
});

test("every identity string is present in all three locales", () => {
  for (const slug of PILOT_SLUGS) {
    const identity = identityForVillage(slug);
    for (const locale of ["en", "ta", "hi"] as const) {
      assert.ok(identity.emphasis[locale]?.trim().length > 0, `${slug} emphasis ${locale}`);
      for (const thread of identity.threads) {
        assert.ok(
          thread.label[locale]?.trim().length > 0,
          `${slug} thread label ${locale}`
        );
      }
    }
  }
});

test("identity imagery points at photographs that exist in the register", () => {
  for (const slug of PILOT_SLUGS) {
    const identity = identityForVillage(slug);
    for (const key of identity.imagery.detail) {
      assert.ok(IMAGERY[key], `${slug} references missing image ${key}`);
      assert.match(IMAGERY[key].src, /^\/images\/.+\.webp$/);
    }
  }
});

test("knowledge threads stay thematic: no custodian, price or date is asserted", () => {
  for (const slug of PILOT_SLUGS) {
    for (const thread of identityForVillage(slug).threads) {
      assert.doesNotMatch(thread.label.en, /₹|\b20\d\d\b|@/);
    }
  }
});
