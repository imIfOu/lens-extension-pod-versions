const test = require("node:test");
const assert = require("node:assert/strict");
const {
  containerStatusLine,
  podContainerStatusAt,
  noContainersStatus,
  shortVersion,
} = require("../dist-test/pod-status-text.js");

const row = (name, image, kind = "container") => ({ key: `${kind}:${name}`, name, kind, image });

test("status line shows the short image name and the tag", () => {
  assert.deepEqual(containerStatusLine(row("app", "nginx:1.27.4")), {
    level: "info",
    text: "nginx 1.27.4",
  });
  assert.deepEqual(containerStatusLine(row("app", "ghcr.io/my-org/my-app:v1.2.3")), {
    level: "info",
    text: "my-app v1.2.3",
  });
  assert.deepEqual(containerStatusLine(row("app", "registry.local:5000/team/api:2.0.1")), {
    level: "info",
    text: "api 2.0.1",
  });
});

test("status line warns on a floating latest tag", () => {
  assert.deepEqual(containerStatusLine(row("app", "nginx")), {
    level: "warning",
    text: "nginx latest",
  });
  assert.deepEqual(containerStatusLine(row("app", "nginx:latest")), {
    level: "warning",
    text: "nginx latest",
  });
});

test("status line shows a short digest for digest-pinned images without a tag", () => {
  assert.equal(shortVersion("redis@sha256:abcdef1234567890abcdef1234567890"), "sha256:abcdef123456");
  assert.deepEqual(containerStatusLine(row("db", "redis@sha256:abcdef1234567890abcdef1234567890")), {
    level: "info",
    text: "redis sha256:abcdef123456",
  });
  // Tag + digest: the tag is the version, and the pin makes it info.
  assert.deepEqual(
    containerStatusLine(row("app", "nginx:1.27.4@sha256:abcdef1234567890abcdef1234567890")),
    { level: "info", text: "nginx 1.27.4" },
  );
});

test("status at an index returns that container's line, or null past the end", () => {
  const rows = [row("app", "nginx:1.27.4"), row("db", "postgres:16.2")];
  assert.deepEqual(podContainerStatusAt(rows, 0), { level: "info", text: "nginx 1.27.4" });
  assert.deepEqual(podContainerStatusAt(rows, 1), { level: "info", text: "postgres 16.2" });
  assert.equal(podContainerStatusAt(rows, 2), null);
  assert.equal(podContainerStatusAt([], 0), null);
});

test("empty pod reports no containers, a pod with containers reports nothing", () => {
  assert.deepEqual(noContainersStatus([]), { level: "info", text: "no containers" });
  assert.equal(noContainersStatus([row("app", "nginx:1.27.4")]), null);
});
