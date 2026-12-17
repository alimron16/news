import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
  normalizeYouTubeUrl,
} from "@/lib/security/youtube";

describe("YouTube Embed URL Security Parser", () => {
  it("extracts video ID from standard watch, youtu.be, shorts, and embed URLs", () => {
    assert.equal(
      extractYouTubeVideoId("https://www.youtube.com/watch?v=aqz-KE-bpKQ"),
      "aqz-KE-bpKQ"
    );
    assert.equal(
      extractYouTubeVideoId("https://youtu.be/aqz-KE-bpKQ?t=12"),
      "aqz-KE-bpKQ"
    );
    assert.equal(
      extractYouTubeVideoId("https://www.youtube.com/shorts/aqz-KE-bpKQ"),
      "aqz-KE-bpKQ"
    );
    assert.equal(
      extractYouTubeVideoId("https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ"),
      "aqz-KE-bpKQ"
    );
  });

  it("normalizes to canonical watch URL and privacy-enhanced embed URL", () => {
    assert.equal(
      normalizeYouTubeUrl("https://youtu.be/aqz-KE-bpKQ"),
      "https://www.youtube.com/watch?v=aqz-KE-bpKQ"
    );
    assert.equal(
      getYouTubeEmbedUrl("https://youtu.be/aqz-KE-bpKQ"),
      "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?rel=0"
    );
  });

  it("rejects non-YouTube domains, javascript: URLs, and malformed video IDs", () => {
    assert.equal(
      extractYouTubeVideoId("javascript:alert('xss')"),
      null
    );
    assert.equal(
      extractYouTubeVideoId("https://evil.com/watch?v=aqz-KE-bpKQ"),
      null
    );
    assert.equal(
      extractYouTubeVideoId("https://youtube.com.evil.com/watch?v=aqz-KE-bpKQ"),
      null
    );
    assert.equal(
      extractYouTubeVideoId("https://www.youtube.com/watch?v=short"),
      null
    );
    assert.equal(extractYouTubeVideoId(""), null);
  });
});
