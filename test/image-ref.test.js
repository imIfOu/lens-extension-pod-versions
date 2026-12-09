const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parseImageReference } = require("../dist-test/image-ref.js");

test("bare image name defaults to docker.io/library and implicit latest", () => {
  const ref = parseImageReference("nginx");
  assert.equal(ref.registry, "docker.io");
  assert.equal(ref.repository, "library/nginx");
  assert.equal(ref.name, "nginx");
  assert.equal(ref.tag, undefined);
  assert.equal(ref.displayTag, "latest");
  assert.equal(ref.isLatest, true);
  assert.equal(ref.isPinned, false);
});

test("explicit tag is parsed", () => {
  const ref = parseImageReference("nginx:1.27.4");
  assert.equal(ref.tag, "1.27.4");
  assert.equal(ref.displayTag, "1.27.4");
  assert.equal(ref.isLatest, false);
});

test("explicit latest tag is flagged", () => {
  const ref = parseImageReference("my-app:latest");
  assert.equal(ref.tag, "latest");
  assert.equal(ref.isLatest, true);
});

test("namespaced image keeps docker.io as registry", () => {
  const ref = parseImageReference("my-org/my-app:2.0.1");
  assert.equal(ref.registry, "docker.io");
  assert.equal(ref.repository, "my-org/my-app");
  assert.equal(ref.name, "my-app");
  assert.equal(ref.tag, "2.0.1");
});

test("custom registry with path and tag", () => {
  const ref = parseImageReference("ghcr.io/my-org/my-app:v1.2.3");
  assert.equal(ref.registry, "ghcr.io");
  assert.equal(ref.repository, "my-org/my-app");
  assert.equal(ref.tag, "v1.2.3");
  assert.equal(ref.isLatest, false);
});

test("registry port is not mistaken for a tag", () => {
  const ref = parseImageReference("localhost:5000/my-app");
  assert.equal(ref.registry, "localhost:5000");
  assert.equal(ref.repository, "my-app");
  assert.equal(ref.tag, undefined);
  assert.equal(ref.isLatest, true);
});

test("digest-only reference is pinned without a tag", () => {
  const ref = parseImageReference("nginx@sha256:abcdef1234");
  assert.equal(ref.digest, "sha256:abcdef1234");
  assert.equal(ref.tag, undefined);
  assert.equal(ref.isPinned, true);
  assert.equal(ref.isLatest, true);
});

test("tag + digest is pinned with an explicit tag", () => {
  const ref = parseImageReference("nginx:1.27@sha256:abcdef1234");
  assert.equal(ref.tag, "1.27");
  assert.equal(ref.digest, "sha256:abcdef1234");
  assert.equal(ref.isPinned, true);
  assert.equal(ref.isLatest, false);
});
