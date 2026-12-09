import { Renderer } from "@k8slens/extensions";
import type { KubeObject } from "@k8slens/kube-object";
import React from "react";
import { PodVersionsPage, PodVersionsIcon } from "./src/pod-versions-page";
import { PodContainerVersions } from "./src/pod-details-item";
import { containersOfPod } from "./src/container-versions-table";
import {
  MAX_STATUS_CONTAINERS,
  noContainersStatus,
  podContainerStatusAt,
  type PodVersionStatus,
} from "./src/pod-status-text";

type Pod = Renderer.K8sApi.Pod;

// Lens's public registration type declares resolve as returning a status,
// but the runtime accepts null: the internal token type is
// `KubeObjectStatus | null` and the status icon filters nulls out.
// Returning null for containers the pod does not have keeps each
// container on its own line without empty entries.
function toLensStatus(status: PodVersionStatus | null) {
  if (!status) return null;
  return {
    level:
      status.level === "warning"
        ? Renderer.K8sApi.KubeObjectStatusLevel.WARNING
        : Renderer.K8sApi.KubeObjectStatusLevel.INFO,
    text: status.text,
  };
}

/**
 * Pod Versions — OpenLens extension.
 *
 * Three extension points (Lens 6.x extension API, @k8slens/extensions):
 *
 * 1. `kubeObjectDetailItems` for kind "Pod" (apiVersions ["v1"]): the
 *    container image versions are injected directly into the native Pod
 *    details drawer, so they are visible on the Pods screen without
 *    leaving it.
 * 2. `clusterPages` + `clusterPageMenus` ("Pods · Versions"): a dedicated
 *    cluster page listing every pod of the active cluster with the image
 *    repository and version tag of each container and init container,
 *    with search and namespace filters.
 * 3. `kubeObjectStatusTexts` for kind "Pod": one line per container in
 *    the Pods list status tooltip, with the short image name and the
 *    version (a warning when the container floats on `latest`).
 *
 * Note: the Lens extension API does not allow rewriting the columns of
 * the built-in Pods list itself, so the versions are surfaced through
 * these three supported extension points instead.
 */
export default class PodVersionsExtension extends Renderer.LensExtension {
  clusterPages = [
    {
      id: "pod-versions",
      components: {
        Page: () => <PodVersionsPage extension={this} />,
      },
    },
  ];

  clusterPageMenus = [
    {
      target: { pageId: "pod-versions" },
      title: "Pods · Versions",
      components: {
        Icon: PodVersionsIcon,
      },
    },
  ];

  kubeObjectDetailItems = [
    {
      kind: "Pod",
      apiVersions: ["v1"],
      // Lens renders detail items by ascending orderNumber, computed as
      // 300 - priority; built-in items sit at orderNumber 10. A priority
      // of 295 puts this section first (orderNumber 5) instead of buried
      // at the very bottom of the pod details drawer.
      priority: 295,
      components: {
        // The base registration types Details for any KubeObject, so the
        // props are typed with the base KubeObject here; `kind: "Pod"`
        // guarantees the object is a Pod at runtime.
        Details: (props: Renderer.Component.KubeObjectDetailsProps) => (
          <PodContainerVersions object={props.object as Pod} />
        ),
      },
    },
  ];

  // One status text per container (up to MAX_STATUS_CONTAINERS), plus one
  // for pods without any container. Lens renders one line per status text
  // in the Pods list status tooltip, so each container gets its own line
  // with its short image name and version, e.g. "catalog-api-helper
  // 0.209.0". A dedicated "Version" column is not possible: the Lens 6.5
  // extension API exposes no column registration for object lists.
  // Containers on a floating `latest` tag are warnings, the others info.
  kubeObjectStatusTexts = [
    {
      kind: "Pod",
      apiVersions: ["v1"],
      resolve: (object: KubeObject) =>
        toLensStatus(noContainersStatus(containersOfPod(object as Pod))),
    },
    ...Array.from({ length: MAX_STATUS_CONTAINERS }, (_, index) => ({
      kind: "Pod",
      apiVersions: ["v1"],
      resolve: (object: KubeObject) =>
        toLensStatus(podContainerStatusAt(containersOfPod(object as Pod), index)),
    })),
  ] as unknown as Renderer.LensExtension["kubeObjectStatusTexts"];
}
