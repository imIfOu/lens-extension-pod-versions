import { parseImageReference } from "./image-ref";
import type { ContainerRow } from "./container-versions-table";

export type PodVersionStatusLevel = "info" | "warning";

export interface PodVersionStatus {
  level: PodVersionStatusLevel;
  text: string;
}

/**
 * Short version summary of a pod, shown as a status text in the native
 * Pods list (kubeObjectStatusTexts). Lens renders it next to the pod's
 * status icon, with a tooltip carrying the text.
 *
 * - Any container on `latest` (or without an explicit tag) stands out as
 *   a warning, naming the container when there is only one.
 * - Otherwise the version tag(s) are shown as info: a single tag for a
 *   single-container pod, the distinct tags for a multi-container pod.
 */
export function podVersionStatus(rows: ContainerRow[]): PodVersionStatus {
  if (rows.length === 0) {
    return { level: "info", text: "no containers" };
  }

  const latest = rows.filter((row) => parseImageReference(row.image).isLatest);

  if (latest.length === 1) {
    return { level: "warning", text: `uses latest: ${latest[0].name}` };
  }

  if (latest.length > 1) {
    return { level: "warning", text: `${latest.length} containers use latest` };
  }

  const tags = [...new Set(rows.map((row) => parseImageReference(row.image).displayTag))];

  if (rows.length === 1) {
    return { level: "info", text: `version: ${tags[0]}` };
  }

  return { level: "info", text: `versions: ${tags.join(", ")}` };
}
