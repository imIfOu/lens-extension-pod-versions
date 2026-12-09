const test = require("node:test");
const assert = require("node:assert/strict");
const { podVersionStatus } = require("../dist-test/pod-status-text.js");

const row = (name, image, kind = "container") => ({ key: `${kind}:${name}`, name, kind, image });

test("single pinned container shows its version as info", () => {
  assert.deepEqual(podVersionStatus([row("app", "nginx:1.27.4")]), {
    level: "info",
    text: "version: 1.27.4",
  });
});

test("single container on latest warns and names it", () => {
  assert.deepEqual(podVersionStatus([row("app", "nginx")]), {
    level: "warning",
    text: "uses latest: app",
  });
  assert.deepEqual(podVersionStatus([row("app", "nginx:latest")]), {
    level: "warning",
    text: "uses latest: app",
  });
});

test("several containers on latest warn with a count", () => {
  assert.deepEqual(
    podVersionStatus([row("app", "nginx"), row("sidecar", "redis:latest"), row("db", "postgres:16")]),
    { level: "warning", text: "2 containers use latest" },
  );
});

test("multi-container pod lists its distinct version tags", () => {
  assert.deepEqual(
    podVersionStatus([row("app", "nginx:1.27.4"), row("db", "postgres:16.2")]),
    { level: "info", text: "versions: 1.27.4, 16.2" },
  );
});

test("empty pod reports no containers", () => {
  assert.deepEqual(podVersionStatus([]), { level: "info", text: "no containers" });
});
