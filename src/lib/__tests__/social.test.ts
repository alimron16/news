import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSocialProfileUrl,
  normalizeSocialHandle,
} from "@/lib/social";

describe("Social Media Handle & Direct Link Builder", () => {
  it("normalizes @handles and pasted profile URLs cleanly", () => {
    assert.equal(normalizeSocialHandle("@budi_santoso"), "budi_santoso");
    assert.equal(
      normalizeSocialHandle("https://instagram.com/warta.gardu/"),
      "warta.gardu"
    );
    assert.equal(
      normalizeSocialHandle("https://tiktok.com/@kreator_indo"),
      "kreator_indo"
    );
  });

  it("builds safe direct HTTPS profile URLs per platform", () => {
    assert.equal(
      buildSocialProfileUrl("INSTAGRAM", "@budi"),
      "https://instagram.com/budi"
    );
    assert.equal(
      buildSocialProfileUrl("TIKTOK", "budi"),
      "https://tiktok.com/@budi"
    );
    assert.equal(
      buildSocialProfileUrl("X", "@budi"),
      "https://x.com/budi"
    );
    assert.equal(
      buildSocialProfileUrl("LINKEDIN", "budi-santoso"),
      "https://linkedin.com/in/budi-santoso"
    );
  });

  it("rejects malicious or invalid social handles", () => {
    assert.equal(normalizeSocialHandle("javascript:alert(1)"), null);
    assert.equal(normalizeSocialHandle("user/../../admin"), null);
    assert.equal(buildSocialProfileUrl("INSTAGRAM", "<script>"), null);
  });
});
