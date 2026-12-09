import { Renderer } from "@k8slens/extensions";
import { observer } from "mobx-react";
import { observable, makeObservable } from "mobx";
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

const menuPanelStyle: React.CSSProperties = {
  position: "absolute",
  top: "calc(100% + 6px)",
  left: 0,
  zIndex: 10,
  minWidth: 280,
  maxWidth: 340,
  maxHeight: 320,
  overflowY: "auto",
  padding: 8,
  borderRadius: 8,
  border: "1px solid var(--borderColor, #2c2f36)",
  background: "var(--contentColor, #1e2127)",
  boxShadow: "0 8px 24px rgba(0, 0, 0, 0.4)",
};

const menuRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  padding: "6px 8px",
  borderRadius: 4,
  fontSize: 13,
  cursor: "pointer",
};

const menuLinkStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  padding: 0,
  color: "var(--textColorAccent, #5aa9ff)",
  fontSize: 12,
  cursor: "pointer",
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
  // MobX 6 requires makeObservable(this) for @observable fields to be
  // reactive. Without it the fields stay plain: the page never leaves
  // "Loading pods…" and the namespace picker never opens. Lens runs
  // MobX with enforceActions: "never", so plain assignments are fine.
  constructor(props: { extension: Renderer.LensExtension }) {
    super(props);
    makeObservable(this);
  }

  @observable private pods: Pod[] = [];
  @observable private loading = true;
  @observable private error = "";
  @observable private filter = "";
  // Empty selection means "all namespaces". The dropdown stays open while
  // picking, so several namespaces can be ticked in one go.
  @observable private selectedNamespaces: string[] = [];
  @observable private nsMenuOpen = false;
  @observable private nsSearch = "";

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
    return Array.from(names).sort();
  }

  private get filteredNamespaces(): string[] {
    const needle = this.nsSearch.trim().toLowerCase();
    if (!needle) return this.namespaces;
    return this.namespaces.filter((ns) => ns.toLowerCase().includes(needle));
  }

  private get namespaceLabel(): string {
    if (this.selectedNamespaces.length === 0) return "All namespaces";
    if (this.selectedNamespaces.length === 1) return this.selectedNamespaces[0];
    return `${this.selectedNamespaces.length} namespaces`;
  }

  private toggleNamespace(ns: string) {
    this.selectedNamespaces = this.selectedNamespaces.includes(ns)
      ? this.selectedNamespaces.filter((n) => n !== ns)
      : [...this.selectedNamespaces, ns];
  }

  private get visiblePods(): Pod[] {
    const needle = this.filter.trim().toLowerCase();
    return this.pods.filter((pod) => {
      if (this.selectedNamespaces.length > 0 && !this.selectedNamespaces.includes(pod.getNs())) {
        return false;
      }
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
          <div style={{ position: "relative" }}>
            <button
              style={{ ...inputStyle, cursor: "pointer", textAlign: "left", minWidth: 200 }}
              onClick={() => {
                this.nsMenuOpen = !this.nsMenuOpen;
              }}
              aria-label="Namespaces"
              aria-expanded={this.nsMenuOpen}
            >
              {this.namespaceLabel} ▾
            </button>
            {this.nsMenuOpen && (
              <>
                <div
                  style={{ position: "fixed", inset: 0, zIndex: 9 }}
                  onClick={() => {
                    this.nsMenuOpen = false;
                  }}
                />
                <div style={menuPanelStyle}>
                  <input
                    style={{ ...inputStyle, minWidth: 0, width: "100%", marginBottom: 8 }}
                    type="search"
                    placeholder="Search namespaces…"
                    value={this.nsSearch}
                    onChange={(event) => {
                      this.nsSearch = event.target.value;
                    }}
                  />
                  <div style={{ display: "flex", gap: 12, padding: "0 8px 8px" }}>
                    <button
                      style={menuLinkStyle}
                      onClick={() => {
                        this.selectedNamespaces = [...this.namespaces];
                      }}
                    >
                      Select all
                    </button>
                    <button
                      style={menuLinkStyle}
                      onClick={() => {
                        this.selectedNamespaces = [];
                      }}
                    >
                      Clear
                    </button>
                  </div>
                  <label style={menuRowStyle}>
                    <input
                      type="checkbox"
                      checked={this.selectedNamespaces.length === 0}
                      onChange={() => {
                        this.selectedNamespaces = [];
                      }}
                    />
                    <span style={{ fontWeight: 600 }}>All namespaces</span>
                  </label>
                  {this.filteredNamespaces.map((ns) => (
                    <label key={ns} style={menuRowStyle}>
                      <input
                        type="checkbox"
                        checked={this.selectedNamespaces.includes(ns)}
                        onChange={() => this.toggleNamespace(ns)}
                      />
                      <span>{ns}</span>
                    </label>
                  ))}
                  {this.filteredNamespaces.length === 0 && (
                    <p style={{ opacity: 0.7, padding: "0 8px" }}>No namespace matches.</p>
                  )}
                </div>
              </>
            )}
          </div>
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
