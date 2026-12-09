import { Renderer } from "@k8slens/extensions";
import { observer } from "mobx-react";
import { observable } from "mobx";
import React from "react";
import { ContainerVersionsTable, containersOfPod } from "./container-versions-table";
import { parseImageReference } from "./image-ref";

const {
  K8sApi: { podsApi },
  Component: { Icon },
} = Renderer;

type Pod = Renderer.K8sApi.Pod;

type IconProps = Renderer.Component.IconProps;

export function PodVersionsIcon(props: IconProps) {
  return <Icon {...props} material="sell" tooltip="Pods · Versions" />;
}

const inputStyle: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 6,
  border: "1px solid var(--borderColor, #2c2f36)",
  background: "transparent",
  color: "inherit",
  fontSize: 13,
  minWidth: 260,
};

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
  padding: "10px 12px",
  borderBottom: "1px solid var(--borderColor, #2c2f36)",
  fontSize: 13,
  verticalAlign: "top",
};

/**
 * Cluster page "Pods · Versions": every pod of the active cluster with,
 * for each container and init container, the image repository and the
 * version tag highlighted. Tags that are missing or "latest" are flagged
 * in amber because they float; pinned (digest) and explicit tags are green.
 */
@observer
export class PodVersionsPage extends React.Component<{ extension: Renderer.LensExtension }> {
  @observable private pods: Pod[] = [];
  @observable private loading = true;
  @observable private error = "";
  @observable private filter = "";
  @observable private namespace = "all";

  async componentDidMount() {
    try {
      // podsApi is pre-configured for the active cluster.
      this.pods = (await podsApi.list()) ?? [];
    } catch (err) {
      this.error = String((err as Error)?.message ?? err);
    } finally {
      this.loading = false;
    }
  }

  private get namespaces(): string[] {
    const names = new Set(this.pods.map((pod) => pod.getNs()));
    return ["all", ...Array.from(names).sort()];
  }

  private get visiblePods(): Pod[] {
    const needle = this.filter.trim().toLowerCase();
    return this.pods.filter((pod) => {
      if (this.namespace !== "all" && pod.getNs() !== this.namespace) return false;
      if (!needle) return true;
      const haystack = [
        pod.getName(),
        pod.getNs(),
        ...containersOfPod(pod).map((row) => `${row.name} ${row.image}`),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }

  private get latestCount(): number {
    let count = 0;
    for (const pod of this.pods) {
      for (const row of containersOfPod(pod)) {
        if (parseImageReference(row.image).isLatest) count += 1;
      }
    }
    return count;
  }

  render() {
    if (this.loading) {
      return (
        <div style={{ padding: 24 }}>
          <h2>Pods · Versions</h2>
          <p>Loading pods…</p>
        </div>
      );
    }
    if (this.error) {
      return (
        <div style={{ padding: 24 }}>
          <h2>Pods · Versions</h2>
          <p style={{ color: "#e35d6a" }}>Could not list pods: {this.error}</p>
        </div>
      );
    }

    const pods = this.visiblePods;
    return (
      <div style={{ padding: 24 }}>
        <h2 style={{ marginTop: 0 }}>Pods · Versions</h2>
        <p style={{ opacity: 0.8 }}>
          {this.pods.length} pods · {this.latestCount} container
          {this.latestCount === 1 ? "" : "s"} on a floating{" "}
          <code>latest</code> tag (highlighted in amber).
        </p>
        <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
          <input
            style={inputStyle}
            type="search"
            placeholder="Filter by pod, namespace, container or image…"
            value={this.filter}
            onChange={(event) => {
              this.filter = event.target.value;
            }}
          />
          <select
            style={inputStyle}
            value={this.namespace}
            onChange={(event) => {
              this.namespace = event.target.value;
            }}
            aria-label="Namespace"
          >
            {this.namespaces.map((ns) => (
              <option key={ns} value={ns}>
                {ns === "all" ? "All namespaces" : ns}
              </option>
            ))}
          </select>
        </div>
        {pods.length === 0 ? (
          <p style={{ opacity: 0.7 }}>No pods match the current filter.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={thStyle}>Pod</th>
                <th style={thStyle}>Namespace</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Containers · image versions</th>
              </tr>
            </thead>
            <tbody>
              {pods.map((pod) => (
                <tr key={pod.getId()}>
                  <td style={{ ...tdStyle, fontWeight: 600 }}>{pod.getName()}</td>
                  <td style={tdStyle}>{pod.getNs()}</td>
                  <td style={tdStyle}>{pod.getStatus()}</td>
                  <td style={tdStyle}>
                    <ContainerVersionsTable rows={containersOfPod(pod)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  }
}
