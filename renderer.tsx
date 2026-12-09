import { Renderer } from "@k8slens/extensions";
import type { KubeObject } from "@k8slens/kube-object";
import React from "react";
import { PodVersionsPage, PodVersionsIcon } from "./src/pod-versions-page";
import { PodContainerVersions } from "./src/pod-details-item";
import { containersOfPod } from "./src/container-versions-table";
import { podVersionStatus } from "./src/pod-status-text";

type Pod = Renderer.K8sApi.Pod;

/**
 * Pod Versions — OpenLens extension.
 *
 * Two extension points (Lens 6.x extension API, @k8slens/extensions):
 *
 * 1. `kubeObjectDetailItems` for kind "Pod" (apiVersions ["v1"]): the
 *    container image versions are injected directly into the native Pod
 *    details drawer, so they are visible on the Pods screen without
 *    leaving it.
 * 2. `clusterPages` + `clusterPageMenus` ("Pods · Versions"): a dedicated
 *    cluster page listing every pod of the active cluster with the image
 *    repository and version tag of each container and init container,
 *    with search and namespace filters.
 *
 * Note: the Lens extension API does not allow rewriting the columns of
 * the built-in Pods list itself, so the versions are surfaced through
 * these two supported extension points instead.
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

  kubeObjectStatusTexts = [
    {
      kind: "Pod",
      apiVersions: ["v1"],
      // Shows the pod's version summary next to its status icon in the
      // native Pods list: a warning when a container uses `latest`, the
      // version tag(s) otherwise. A dedicated "Version" column is not
      // possible: the Lens 6.5 extension API exposes no column
      // registration for object lists.
      resolve: (object: KubeObject) => {
        const status = podVersionStatus(containersOfPod(object as Pod));

        return {
          level:
            status.level === "warning"
              ? Renderer.K8sApi.KubeObjectStatusLevel.WARNING
              : Renderer.K8sApi.KubeObjectStatusLevel.INFO,
          text: status.text,
        };
      },
    },
  ];
}
