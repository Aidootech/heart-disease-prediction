/**
 * Lightweight, dependency-free accessibility regression checks.
 *
 * These checks do not replace manual keyboard testing or axe/Playwright
 * audits. They protect the accessibility contracts that are easy to
 * accidentally remove in later changes.
 *
 * Run with:  npm run test:a11y
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const app = fs.readFileSync(path.join(root, "public", "assets", "app.js"), "utf8");
const css = fs.readFileSync(path.join(root, "public", "assets", "styles.css"), "utf8");
const html = fs.readFileSync(path.join(root, "public", "index.html"), "utf8");

function block(source, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = source.match(new RegExp(escaped + "\\s*\\{([\\s\\S]*?)\\}"));
  return match ? match[1] : "";
}

test("stress radios are visually hidden but remain keyboard-focusable", () => {
  const rules = block(css, ".stress-btn input");
  assert.ok(rules, "stress radio rule must exist");
  assert.doesNotMatch(rules, /display\s*:\s*none/);
  assert.doesNotMatch(rules, /visibility\s*:\s*hidden/);
  assert.match(rules, /clip\s*:/);
  assert.match(rules, /position\s*:\s*absolute/);
  assert.match(app, /<fieldset class="stress-q"/);
  assert.match(app, /<legend class="stress-q-title"/);
  assert.match(app, / required \/><span>/);
  assert.match(css, /\.stress-btn:focus-within/);
});

test("direct and guided forms use fieldsets, legends and error associations", () => {
  assert.match(app, /<fieldset class="field" data-field=/);
  assert.match(app, /<legend class="field-label">/);
  assert.match(app, /aria-describedby="f-' \+ item\.name/);
  assert.match(app, /aria-describedby="' \+ esc\(inputId\)/);
  assert.match(app, /input\.setAttribute\("aria-invalid"/);
  assert.match(app, /field\.setAttribute\("aria-invalid"/);
  assert.match(app, /role="alert"/);
  assert.match(css, /\.field-error::before/);
  assert.match(css, /\.field input:focus[\s\S]*?outline:\s*2px/);
});

test("modal has dialog semantics, focus containment and focus restoration", () => {
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-modal="true"/);
  assert.match(html, /aria-labelledby="assessmentTitle"/);
  assert.match(html, /aria-describedby="assessmentSubtitle"/);
  assert.match(app, /function trapModalFocus/);
  assert.match(app, /assessmentOpener/);
  assert.match(app, /shell\.inert = true/);
  assert.match(app, /shell\.inert = false/);
  assert.match(app, /opener\.focus\(\)/);
  assert.match(app, /event\.key === "Escape"/);
});

test("dataset tabs expose tab semantics and arrow-key navigation", () => {
  assert.match(app, /role="tablist"/);
  assert.match(app, /role="tab"/);
  assert.match(app, /role="tabpanel"/);
  assert.match(app, /aria-selected/);
  assert.match(app, /aria-controls="datasetPanel"/);
  assert.match(app, /ArrowRight/);
  assert.match(app, /ArrowLeft/);
  assert.match(app, /Home/);
  assert.match(app, /End/);
});

test("navigation, drawer and notifications expose accessible state", () => {
  assert.match(html, /aria-controls="sidebar"/);
  assert.match(html, /aria-controls="notificationPanel"/);
  assert.match(app, /sidebar\.inert = mobile && !open/);
  assert.match(app, /Close navigation/);
  assert.match(app, /Open navigation/);
  assert.match(app, /aria-current/);
});

test("page has a skip link, visible boot status and focusable main content", () => {
  assert.match(html, /class="skip-link"[^>]*href="#view"/);
  assert.match(html, /id="skipLink"/);
  assert.match(html, /id="bootScreen" role="status"/);
  assert.match(html, /id="view" tabindex="-1"/);
  assert.match(app, /function hideBootScreen/);
  assert.match(html, /role="alert" aria-live="assertive"/);
});

test("contrast tokens and control boundaries meet targeted values", () => {
  assert.match(css, /--slate-400:\s*#64748b/);
  assert.match(css, /--amber:\s*#b45309/);
  assert.match(css, /--green:\s*#15803d/);
  assert.match(css, /--control-line:\s*#7d8b9c/);
  assert.match(css, /\.field input::placeholder[\s\S]*?color:\s*var\(--slate-500\)/);
});

test("slideshow dots have accessible button semantics and 24px targets", () => {
  assert.doesNotMatch(app, /aria-selected="' \+[\s\S]{0,40}slide-dot/);
  assert.match(app, /aria-pressed=/);
  assert.match(app, /role="group" aria-label="Choose slide"/);
  assert.match(css, /\.slide-dot\s*\{[\s\S]*?width:\s*24px;[\s\S]*?height:\s*24px/);
});
