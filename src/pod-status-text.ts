import { parseImageReference } from "./image-ref";
import type { ContainerRow } from "./container-versions-table";

export type PodVersionStatusLevel = "info" | "warning";

export interface PodVersionStatus {
  level: PodVersionStatusLevel;
  text: string;
}

/**
 * Maximum number of containers covered by the per-container status lines
 * in the native Pods list. Pods with more containers only show the first
 * ones there; the dedicated "Pods · Versions" page lists them all.
 */
export const MAX_STATUS_CONTAINERS = 10;

/**
 * Version shown for one container: the explicit tag, a short digest when
 * the image is pinned by digest without a tag, or "latest" otherwise.
 */
export function shortVersion(image: string): string {
  const ref = parseImageReference(image);
  if (ref.tag) return ref.tag;
  if (ref.digest) {
    const [algo, hex] = ref.digest.split(":");
    return hex ? `${algo}:${hex.slice(0, 12)}` : ref.digest;
  }
  return "latest";
}

/**
 * One status line for a single container: "<image name> <version>", e.g.
 * "catalog-api-helper 0.209.0" or "nginx latest".
 *
 * The image name is the last segment of the repository (after the last
 * "/"), so registries and organization prefixes stay out of the list.
 * A container on a floating `latest` tag (explicit or implicit, without
 * a pinning digest) is a warning; the others are info.
 */
export function containerStatusLine(row: ContainerRow): PodVersionStatus {
  const ref = parseImageReference(row.image);
  return {
    level: ref.isLatest && !ref.isPinned ? "warning" : "info",
    text: `${ref.name} ${shortVersion(row.image)}`,
  };
}

/**
 * Status line for the container at `index` (init containers first, as in
 * containersOfPod), or null when the pod has no container at that index.
 *
 * Registered once per index, so each container gets its own line in the
 * Pods list status tooltip: Lens renders one line per status text, and
 * the tooltip CSS collapses plain newlines, so a single multi-line
 * string would not work.
 */
export function podContainerStatusAt(rows: ContainerRow[], index: number): PodVersionStatus | null {
  const row = rows[index];
  return row ? containerStatusLine(row) : null;
}

/** Info line for a pod without any container, null otherwise. */
export function noContainersStatus(rows: ContainerRow[]): PodVersionStatus | null {
  return rows.length === 0 ? { level: "info", text: "no containers" } : null;
}
