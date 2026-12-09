import { Renderer } from "@k8slens/extensions";
import React from "react";
import { ContainerVersionsTable, containersOfPod } from "./container-versions-table";

const {
  Component: { DrawerTitle },
} = Renderer;

type Pod = Renderer.K8sApi.Pod;

/**
 * Detail item injected into the native Pod details drawer
 * (kubeObjectDetailItems, kind "Pod", apiVersions ["v1"]).
 * Shows every container and init container of the pod with its image
 * repository and version tag highlighted.
 */
export function PodContainerVersions({ object: pod }: { object: Pod }) {
  return (
    <div>
      <DrawerTitle>Container image versions</DrawerTitle>
      <ContainerVersionsTable rows={containersOfPod(pod)} />
    </div>
  );
}
