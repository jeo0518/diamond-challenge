import { describe, expect, it } from "vitest";
import { buildEmail, escapeHtml } from "./email";

describe("emails", () => {
  it("escapes HTML so names can't inject markup", () => {
    expect(escapeHtml(`<b>"Al" & 'Bo'</b>`)).toBe("&lt;b&gt;&quot;Al&quot; &amp; &#39;Bo&#39;&lt;/b&gt;");
  });

  it("has matching text and HTML versions with the button link", () => {
    const e = buildEmail("a@b.com", "Hi", ["Hello <Sam>", "Line two"], { label: "Open", url: "https://x.test/a?b=1&c=2" });
    expect(e.text).toContain("Hello <Sam>");
    expect(e.text).toContain("Open: https://x.test/a?b=1&c=2");
    expect(e.html).toContain("Hello &lt;Sam&gt;");
    expect(e.html).toContain('href="https://x.test/a?b=1&amp;c=2"');
  });
});
