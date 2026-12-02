# X5 Driver Display

An MGU Store app for BMW iDrive 7 with four sporty, readable cluster designs:

- **M Digital** — angular blue and red speed/RPM scales, central speed and gear, and compact hybrid readings.
- **M Track** — central speed with a tachometer ring and battery/range side gauges.
- **E46 Classic** — twin speed and RPM dials inspired by the E46 M3, with a clear centre for the gear or map.
- **Hybrid Map** — centred Waze window with battery and range gauges at the sides.

All designs leave the BMW top warning area, right gear/eDrive readout areas, and lower information strip unobstructed. The native lower strip stays visible by default because some KOMBI versions draw black boxes when that region is covered. Recent X5 photos show that readouts can start above the nominal strip, so version 1.7.1 reserves a larger lower band and removes the M Digital full-width lower stripe. Turn on **Show Waze map inside the theme** in the Map tab; compatible Waze-on-Cluster and `cluster-render` installations are required. The map appears in the centre window.

The Settings tab has independent switches for the clock, battery gauge, and engine/oil temperatures. Readings are read-only. A value appears as `--` when the car or renderer has not supplied it. Demo values and automatic startup are off by default. Select **BMW's original display** to remove the overlay.

Version 1.7.1 moves all dashboard content above the expanded BMW readout clearance and removes the lower M Digital stripe that overlapped factory values. Version 1.7.0 added compact renderer sheets, a one-time reset to the safe bottom-strip default, and checks for widget positions against factory and M-car areas.

This app cannot access the car's live front, rear, or side camera video, nor the turn-signal state. Camera views therefore are not offered as dashboard widgets. Camera video remains under the car's own camera system and safety rules.

## Requirements

- BMW MGU / iDrive 7 and MGU Store.
- `cluster-render` from `robertnisipeanu/idrive-apps`.
- For the map: compatible **Waze on Cluster** and `cluster-render` versions, as reported in the app's Map tab.

## Build and in-car review

The drawings and picker previews are generated from `design/generate.js`. The generator rejects non-background widgets that overlap measured factory zones or extend below the visible dashboard area. A desktop preview build checks package preparation, but it cannot confirm the cluster's actual brightness, sensor availability, map placement, or warning visibility in a specific X5. Keep BMW's original display available and make any in-car review while parked.

The centre-screen picker and some rendering code are adapted from the MIT-licensed [bimmer-lab/apps Cluster Themes](https://github.com/bimmer-lab/apps/tree/main/apps/cluster_themes); the `cluster-render` client has its own license. See `LICENSE` and `NOTICE` for attribution.

## Build

```sh
node apps/x5_cluster_themes/design/generate.js
python kit/tools/build.py --preview-only x5_cluster_themes
```

The local preview build is not installable. MGU Store creates the installable package on the head unit.
