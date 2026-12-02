# X5 Driver Display

An MGU Store app for BMW iDrive 7 with four sporty, readable cluster designs:

- **M Digital** — angular blue and red speed/RPM scales, central speed and gear, and compact hybrid readings. The 46 scale intervals are drawn together in one renderer layer; they are not 46 separate layers.
- **M Track** — central speed with a tachometer ring and battery/range side gauges.
- **E46 Classic** — twin speed and RPM dials inspired by the E46 M3, with a clear centre for the gear or map.
- **Hybrid Map** — centred Waze window with battery and range gauges at the sides.

All designs use a dark, opaque dashboard field so the original BMW readings do not show through. A small opening remains for the seat-belt warning. Turn on **Show Waze map inside the theme** in the Map tab; compatible Waze-on-Cluster and `cluster-render` installations are required. The map appears in the centre window.

The Settings tab has independent switches for the clock, battery gauge, and engine/oil temperatures. Readings are read-only. A value appears as `--` when the car or renderer has not supplied it. Demo values and automatic startup are off by default. Select **BMW's original display** to remove the overlay.

Version 1.6.1 keeps left, centre, and right readouts in separate compact renderer sheets. This avoids large mostly transparent image layers and reduces the chance of a partially drawn design when other apps use the cluster renderer's shared memory.

This app cannot access the car's live front, rear, or side camera video, nor the turn-signal state. Camera views therefore are not offered as dashboard widgets. Camera video remains under the car's own camera system and safety rules.

## Requirements

- BMW MGU / iDrive 7 and MGU Store.
- `cluster-render` from `robertnisipeanu/idrive-apps`.
- For the map: compatible **Waze on Cluster** and `cluster-render` versions, as reported in the app's Map tab.

## Build and in-car review

The drawings and picker previews are generated from `design/generate.js`. A desktop preview build checks package preparation, but it cannot confirm the cluster's actual geometry, brightness, sensor availability, map placement, or warning visibility in a specific X5. Keep BMW's original display available and make any in-car review while parked.

The centre-screen picker and some rendering code are adapted from the MIT-licensed [bimmer-lab/apps Cluster Themes](https://github.com/bimmer-lab/apps/tree/main/apps/cluster_themes); the `cluster-render` client has its own license. See `LICENSE` and `NOTICE` for attribution.

## Build

```sh
node apps/x5_cluster_themes/design/generate.js
python kit/tools/build.py --preview-only x5_cluster_themes
```

The local preview build is not installable. MGU Store creates the installable package on the head unit.
