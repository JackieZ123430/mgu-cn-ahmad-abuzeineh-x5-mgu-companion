# X5 Driver Display

An MGU Store app that offers fourteen original instrument-cluster designs for BMW iDrive 7. **Vantage Hybrid** is the default: opposing speed and engine RPM arcs frame the live gear and speed, with hybrid battery and range at the sides. Version 1.3.4 added static tracks and native vector previews. Version 1.3.6 aligned the arcs with the renderer and strengthened their colors. Version 1.3.7 moves the Vantage arcs farther from the centre, draws the dial numbers inside the tracks, moves Halo's scale labels off its ring, and adds space between adjacent gear labels across the designs. It also fixes the overlapping readouts in Split, Vector, and Roadline. Version 1.3.8 hides the original BMW bottom-strip readouts by default, while leaving a clear opening for the seat-belt warning; the setting can restore the original strip. The new positions still need an in-car check on each design. Values are read-only and appear when MGU exposes them. **Halo Hybrid**, **Apex Sport**, and **Roadline** remain available. Automatic startup is off, and demo values are off. Select **BMW's original display** to remove the overlay.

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
