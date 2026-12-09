/**
 * Parse a container image reference (Docker distribution reference format)
 * into its parts: registry, repository, tag and digest.
 *
 * Examples:
 *   nginx                        -> registry docker.io, repository library/nginx, tag <none> (implicit latest)
 *   nginx:1.27                   -> tag 1.27
 *   my-org/my-app:2.0.1          -> registry docker.io, repository my-org/my-app, tag 2.0.1
 *   ghcr.io/my-org/app:v1.2.3    -> registry ghcr.io, tag v1.2.3
 *   registry.local:5000/app@sha256:abc... -> digest sha256:abc..., no tag
 *   nginx:1.27@sha256:abc...     -> tag 1.27 + digest (pinned)
 */
export interface ParsedImageRef {
  /** The reference exactly as written in the Pod spec. */
  raw: string;
  /** Registry host, e.g. "docker.io", "ghcr.io", "registry.k8s.io". */
  registry: string;
  /** Repository path without registry and without tag/digest, e.g. "library/nginx". */
  repository: string;
  /** Last path segment of the repository, e.g. "nginx". */
  name: string;
  /** Explicit tag, if any (undefined when the reference has no ":tag"). */
  tag?: string;
  /** Digest, e.g. "sha256:abc…", if the reference uses "@digest". */
  digest?: string;
  /** True when the effective tag is "latest" (explicit or implicit). */
  isLatest: boolean;
  /** True when a digest is present (immutable, pinned reference). */
  isPinned: boolean;
  /** Tag to display: the explicit tag, or "latest" when none is given. */
  displayTag: string;
}

const DEFAULT_REGISTRY = "docker.io";

/**
 * Split "name[:tag][@digest]" into its components.
 * A ":" only introduces a tag when it appears after the last "/"
 * (otherwise it is a registry port, e.g. "localhost:5000/app").
 */
export function parseImageReference(image: string): ParsedImageRef {
  const raw = image;
  let remainder = image.trim();
  let digest: string | undefined;

  const digestIndex = remainder.indexOf("@");
  if (digestIndex !== -1) {
    digest = remainder.slice(digestIndex + 1) || undefined;
    remainder = remainder.slice(0, digestIndex);
  }

  let tag: string | undefined;
  const lastSlash = remainder.lastIndexOf("/");
  const lastColon = remainder.lastIndexOf(":");
  if (lastColon > lastSlash) {
    tag = remainder.slice(lastColon + 1) || undefined;
    remainder = remainder.slice(0, lastColon);
  }

  // First path component is a registry when it contains "." or ":"
  // (a port) or is "localhost". Otherwise Docker Hub is implied.
  const firstSlash = remainder.indexOf("/");
  let registry = DEFAULT_REGISTRY;
  let repository = remainder;
  if (firstSlash !== -1) {
    const first = remainder.slice(0, firstSlash);
    if (first.includes(".") || first.includes(":") || first === "localhost") {
      registry = first;
      repository = remainder.slice(firstSlash + 1);
    }
  }
  // Docker Hub implicitly prefixes single-component names with "library/".
  // Custom registries do not get that prefix.
  if (registry === DEFAULT_REGISTRY && !repository.includes("/")) {
    repository = `library/${repository}`;
  }

  const name = repository.slice(repository.lastIndexOf("/") + 1);
  const isLatest = (tag ?? "latest") === "latest";
  const displayTag = tag ?? "latest";

  return {
    raw,
    registry,
    repository,
    name,
    tag,
    digest,
    isLatest,
    isPinned: Boolean(digest),
    displayTag,
  };
}
