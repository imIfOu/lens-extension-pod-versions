# lens-extension-pod-versions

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

Requires OpenLens 6.5 or later.

**From npm:** in Lens, go to **Lens → Extensions** and paste
`lens-extension-pod-versions` in the install field, then restart
OpenLens.

**If that doesn't work** (the extension shows up but nothing loads),
quit OpenLens and install it manually with this terminal command
(macOS — Linux: `~/.config/Lens/node_modules/`, Windows:
`%APPDATA%\Lens\node_modules\`):

```bash
cd "/Users/florian/Library/Application Support/OpenLens/node_modules"
rm -rf lens-extension-pod-versions @imifou/lens-extension-pod-versions
curl -L -o /tmp/lens-pod-versions.tgz https://github.com/imIfOu/lens-extension-pod-versions/releases/download/v0.1.4/lens-extension-pod-versions-0.1.4.tgz
mkdir lens-extension-pod-versions
tar -xzf /tmp/lens-pod-versions.tgz -C lens-extension-pod-versions --strip-components=1
ls lens-extension-pod-versions/dist
```

The last command should list `main.js` and `renderer.js`. Restart
OpenLens — the "Pods · Versions" page is at the bottom of the cluster
sidebar.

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
