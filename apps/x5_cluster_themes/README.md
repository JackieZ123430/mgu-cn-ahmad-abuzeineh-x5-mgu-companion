# X5 Driver Display

An MGU Store app that offers fourteen original instrument-cluster designs for BMW iDrive 7. **Vantage Hybrid** is the default: opposed speed and engine RPM arcs frame the live gear and speed, with hybrid battery and range at the sides. Version 1.3.4 adds bright, segmented image tracks behind the live arcs, so the dials remain visible at zero speed and if the car's renderer fails to draw an effect layer. It also draws the cluster design previews as native vectors, fixing the blank preview cards on the centre screen. The RPM and speed values remain live, when MGU exposes them. The changes are tested locally; the new tracks and previews still need an in-car check. **Halo Hybrid**, **Apex Sport**, and **Roadline** remain available. The factory bottom strip stays visible, automatic startup is off, and demo values are off. Select **BMW's original display** to remove the overlay.

The fourteen dashboard designs are new for this project. The centre-screen picker and some rendering code are adapted from the MIT-licensed [bimmer-lab/apps Cluster Themes](https://github.com/bimmer-lab/apps/tree/main/apps/cluster_themes); the `cluster-render` client has its own license. See `LICENSE` and `NOTICE` for attribution. Reusing that open-source foundation does not guarantee BMW compatibility.

## Requirements

- BMW MGU / iDrive 7 and MGU Store.
- `cluster-render` from `robertnisipeanu/idrive-apps`.
- Add this repository as an MGU Store source. MGU Store builds the installable package on the head unit using its own SDK.

## Readings and vehicle compatibility

Speed and selector position are read-only vehicle signals. A missing value is shown as `--`; the app no longer fills missing readings with a simulated drive by default. The status line reports whether a live speed signal has arrived. Hybrid battery charge is optional and may show `--` if the vehicle does not expose the required read-only signal.

This release has not yet been verified in the owner's 2022 X5 xDrive45e. The fact that the MGU Store installs the app does not verify the drawing or each signal on that specific cluster. BMW warning visibility above a custom overlay also remains unverified. Use the original BMW display if anything looks wrong.

## Build

```sh
node apps/x5_cluster_themes/design/generate.js
python kit/tools/build.py --preview-only x5_cluster_themes
```

The local preview build is not installable. MGU Store creates the installable package on the vehicle.
