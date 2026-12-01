# X5 Driver Display

An MGU Store app for BMW iDrive 7 with three redesigned cluster layouts:

- **M Sport** — a large circular speed gauge with separate battery and range dials.
- **Neo Twin** — side-by-side circular speed and engine-RPM gauges.
- **Hybrid Map** — a centred Waze map window, side battery and range dials, and speed below the map.

All three layouts reserve a centred Waze window. Turn on **Show Waze map inside the theme** in the Map tab; a compatible Waze-on-Cluster and `cluster-render` installation is required. Waze is displayed above BMW's own map view and the design returns when Waze leaves the cluster.

The Settings tab has independent switches for the clock, hybrid battery gauge, and engine/oil temperatures. The readings are read-only. A value appears as `--` when the car or renderer has not supplied it. The original BMW bottom-strip readouts remain covered by default, with a clear opening for the seat-belt warning; Settings can restore the strip. Demo values and automatic startup are off by default. Select **BMW's original display** to remove the overlay.

This app cannot access the car's live front, rear, or side camera video, nor the turn-signal state. Camera views therefore are not offered as dashboard widgets. MGU Store apps do not receive the BMW camera stream through this app's vehicle-signal interface; camera video remains under the car's own camera system and safety rules.

## Requirements

- BMW MGU / iDrive 7 and MGU Store.
- `cluster-render` from `robertnisipeanu/idrive-apps`.
- For the map: compatible **Waze on Cluster** and `cluster-render` versions, as reported in the app's Map tab.

## Verification status

The 1.4.0 drawings and previews are generated from `design/generate.js`. A desktop build can check package preparation, but it cannot confirm the cluster's actual geometry, brightness, signal availability, map placement, or warning visibility in a specific X5. Keep BMW's original display available and make any in-car check while parked.

The centre-screen picker and some rendering code are adapted from the MIT-licensed [bimmer-lab/apps Cluster Themes](https://github.com/bimmer-lab/apps/tree/main/apps/cluster_themes); the `cluster-render` client has its own license. See `LICENSE` and `NOTICE` for attribution.

## Build

```sh
node apps/x5_cluster_themes/design/generate.js
python kit/tools/build.py --preview-only x5_cluster_themes
```

The local preview build is not installable. MGU Store creates the installable package on the head unit.
