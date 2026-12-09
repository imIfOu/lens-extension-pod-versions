# @imifou/lens-extension-pod-versions

An [OpenLens](https://github.com/lensapp/lens) extension that puts container
image versions front and center on the Pods screen.

For every pod, it shows — for each container **and** init container — the
image repository and the version tag, with the tag highlighted:

- 🟢 **Explicit tag** (e.g. `1.27.4`, `v2.0.1`) — a fixed, reproducible version.
- 🟡 **`latest` (or no tag at all)** — a floating tag, flagged in amber
  because the image behind it can change at any time.
- 📌 **Digest-pinned** (`tag@sha256:…`) — immutable, shown as `tag · pinned`.

## What it adds in Lens

The Lens extension API does not let an extension rewrite the columns of
the built-in Pods list, so the versions are surfaced through the
supported extension points instead:

1. **Pod details drawer** (`kubeObjectDetailItems`, kind `Pod`,
   apiVersions `["v1"]`) — open any pod from the Pods screen and a
   "Container image versions" section lists its containers and init
   containers with their image and version tag. It is shown first, at
   the top of the drawer.
2. **Pods list status** (`kubeObjectStatusTexts`, kind `Pod`,
   apiVersions `["v1"]`) — in the native Pods list, each pod carries a
   status indicator next to its status icon. Hovering it shows one line
   per container with the short image name and the version, e.g.
   `catalog-api-helper 0.209.0` (a warning when the container floats on
   a `latest` tag, a short digest when it is pinned by digest without a
   tag).
3. **Cluster page "Pods · Versions"** (`clusterPages` +
   `clusterPageMenus`) — a page in the cluster sidebar listing every pod
   of the active cluster with its containers' image versions, with a
   text filter and a namespace picker. The picker is a dropdown with
   checkboxes: tick several namespaces at once, search them, or use
   "Select all" / "Clear" (no selection means all namespaces).

## Install

Requires OpenLens 6.5 or later (extension API `@k8slens/extensions`
`^6.5`).

**From npm (recommended):** in Lens, go to **Lens → Extensions** and
paste the package name in the install field:

```
@imifou/lens-extension-pod-versions
```

Lens installs it from the npm registry, the same way as
`@alebcay/openlens-node-pod-menu` or `@nevalla/kube-resource-map`.
Then restart OpenLens if the extension does not show up right away.

> If you previously installed the unscoped `lens-extension-pod-versions`
> (versions 0.1.0–0.1.2), uninstall it first: the scoped package is the
> same extension under its new name, and keeping both would register
> everything twice.

**Manual install (fallback):** download a release `.tgz`, extract it
into the Lens extensions directory, then restart OpenLens (or go to
**Lens → Extensions** and enable `@imifou/lens-extension-pod-versions`):

- macOS: `~/Library/Application Support/OpenLens/node_modules/`
- Linux: `~/.config/Lens/node_modules/`
- Windows: `%APPDATA%\Lens\node_modules\`

```bash
cd "/Users/florian/Library/Application Support/OpenLens/node_modules"
curl -L -o /tmp/lens-pod-versions.tgz https://github.com/imIfOu/lens-extension-pod-versions/releases/download/v0.1.3/imifou-lens-extension-pod-versions-0.1.3.tgz
mkdir -p lens-extension-pod-versions
tar -xzf /tmp/lens-pod-versions.tgz -C lens-extension-pod-versions --strip-components=1
```

> The URL install field in Lens 6.5.2 sometimes leaves the extension
> folder empty (the extension shows as installed but nothing loads);
> the manual extraction above is the reliable workaround.

## Build from source

```bash
npm install
npm run build   # outputs dist/main.js and dist/renderer.js
```

For development with rebuild on change:

```bash
npm run dev
```

> Note: `npm install` needs `--ignore-scripts` on machines where the
> native `node-pty` dependency (pulled in by `@k8slens/extensions`)
> cannot be built — it is only used by the Lens terminal at runtime,
> not by this extension's build:
>
> ```bash
> npm install --ignore-scripts
> ```

Run the unit tests (image reference parsing and pod version status):

```bash
npm test
```

## Project layout

```
.
├── main.ts                  # Main-process entry point (minimal)
├── renderer.tsx             # Renderer extension: registers the pages and
│                            # the Pod detail item
├── src/
│   ├── image-ref.ts         # Container image reference parser
│   ├── container-versions-table.tsx  # Shared versions table + tag badges
│   ├── pod-versions-page.tsx         # "Pods · Versions" cluster page
│   ├── pod-details-item.tsx          # Pod details drawer section
│   ├── pod-status-text.ts            # Per-container status lines for the Pods list
├── test/
│   ├── image-ref.test.js    # Parser unit tests (node:test)
│   └── pod-status-text.test.js  # Status summary unit tests (node:test)
├── webpack.config.js        # Dual main/renderer bundles, Lens externals
└── tsconfig.json
```

## How it works

- The renderer extension uses the public Lens extension API
  (`Renderer.LensExtension` from `@k8slens/extensions`).
- Pods are read for the active cluster with `Renderer.K8sApi.podsApi.list()`;
  containers come from `Pod.getContainers()` and init containers from
  `Pod.getInitContainers()`.
- Image references are parsed locally (`src/image-ref.ts`, Docker
  reference format: `[registry/]repository[:tag][@digest]`), so no
  extra network call is needed.

## License

MIT
