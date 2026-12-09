import { Renderer } from "@k8slens/extensions";
import React from "react";
import { parseImageReference } from "./image-ref";

type Container = Renderer.K8sApi.IPodContainer;

export interface ContainerRow {
  key: string;
  name: string;
  kind: "container" | "init-container";
  image: string;
}

const thStyle: React.CSSProperties = {
  textAlign: "left",
  padding: "8px 12px",
  borderBottom: "1px solid var(--borderColor, #2c2f36)",
  fontSize: 12,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
  opacity: 0.7,
};

const tdStyle: React.CSSProperties = {
  padding: "8px 12px",
  borderBottom: "1px solid var(--borderColor, #2c2f36)",
  fontSize: 13,
  verticalAlign: "top",
};

const monoStyle: React.CSSProperties = {
  fontFamily: "var(--font-mono, monospace)",
  wordBreak: "break-all",
};

const tagBaseStyle: React.CSSProperties = {
  display: "inline-block",
  fontFamily: "var(--font-mono, monospace)",
  fontWeight: 700,
  fontSize: 13,
  padding: "2px 10px",
  borderRadius: 999,
  whiteSpace: "nowrap",
};

/** A version tag badge: amber when the version is "latest"/missing, green otherwise. */
export function VersionTag({ image }: { image: string }) {
  const ref = parseImageReference(image);
  const style: React.CSSProperties = {
    ...tagBaseStyle,
    color: ref.isLatest ? "#f5a623" : "#7bcb84",
    background: ref.isLatest ? "rgba(245, 166, 35, 0.15)" : "rgba(123, 203, 132, 0.15)",
    border: `1px solid ${ref.isLatest ? "rgba(245, 166, 35, 0.5)" : "rgba(123, 203, 132, 0.5)"}`,
  };
  const title = ref.isPinned
    ? `Pinned by digest ${ref.digest}`
    : ref.isLatest
      ? "No explicit version: this container always pulls the floating \"latest\" tag"
      : `Explicit version tag: ${ref.displayTag}`;
  return (
    <span style={style} title={title}>
      {ref.isPinned ? `${ref.displayTag} · pinned` : ref.displayTag}
      {ref.tag === undefined ? " (implicit)" : ""}
    </span>
  );
}

function containerRows(containers: Container[], kind: ContainerRow["kind"]): ContainerRow[] {
  return (containers ?? []).map((container) => ({
    key: `${kind}:${container.name}`,
    name: container.name,
    kind,
    // `image` is optional in the API types; a container without an image
    // is invalid in Kubernetes, but stay defensive.
    image: container.image ?? "",
  }));
}

export function containersOfPod(pod: {
  getContainers(): Container[];
  getInitContainers(): Container[];
}): ContainerRow[] {
  return [
    ...containerRows(pod.getInitContainers(), "init-container"),
    ...containerRows(pod.getContainers(), "container"),
  ];
}

/** Table of a pod's containers with the image repository and version tag highlighted. */
export function ContainerVersionsTable({ rows }: { rows: ContainerRow[] }) {
  if (rows.length === 0) {
    return <p style={{ opacity: 0.7 }}>No containers found for this pod.</p>;
  }
  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr>
          <th style={thStyle}>Container</th>
          <th style={thStyle}>Image</th>
          <th style={thStyle}>Version</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const ref = parseImageReference(row.image);
          return (
            <tr key={row.key}>
              <td style={tdStyle}>
                {row.name}
                {row.kind === "init-container" && (
                  <span
                    style={{
                      marginLeft: 8,
                      fontSize: 11,
                      padding: "1px 8px",
                      borderRadius: 999,
                      background: "rgba(120, 144, 255, 0.15)",
                      color: "#8fa8ff",
                      border: "1px solid rgba(120, 144, 255, 0.4)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    init
                  </span>
                )}
              </td>
              <td style={{ ...tdStyle, ...monoStyle }}>
                <span style={{ opacity: 0.7 }}>{ref.registry}/</span>
                {ref.repository}
              </td>
              <td style={tdStyle}>
                <VersionTag image={row.image} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
