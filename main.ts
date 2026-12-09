import { Main } from "@k8slens/extensions";

/**
 * Pod Versions — main-process entry point.
 * This extension needs no main-process behaviour; everything runs in the
 * renderer (see renderer.tsx). The class only exists because Lens expects
 * both entry points declared in package.json.
 */
export default class PodVersionsMainExtension extends Main.LensExtension {
  async onActivate() {
    console.log("[lens-extension-pod-versions] activated");
  }

  async onDeactivate() {
    console.log("[lens-extension-pod-versions] deactivated");
  }
}
