# X5 Driver Display

An MGU Store app for BMW iDrive 7 with four sporty, readable cluster designs:

- **M Digital** — angular blue and red speed/RPM scales, central speed and gear, and compact hybrid readings.
- **M Track** — central speed with a tachometer ring and battery/range side gauges.
- **E46 Classic** — twin speed and RPM dials inspired by the E46 M3, with a clear centre for the gear or map.
- **Hybrid Map** — centred Waze window with battery and range gauges at the sides.

The iDrive 7 `panel` layer sits over the stock gauges but below BMW's factory telltales and pop-ups. Research of a working G05 X5 xDrive45e cluster app places the factory information strip at y=646. Three designs now use that measured boundary and place their own optional readings in the space above it; **E46 Classic stays at the old 590px boundary as a control**. BMW's own bottom strip remains visible below y=646 in every design, so its range, time, mode, gear and warning information are expected to remain. The four designs compare different uses of the safe area: M Digital adds fuel/oil bars, M Track and Hybrid Map add engine/oil temperatures, and E46 Classic keeps the conservative baseline. Turn on **Show Waze map inside the theme** in the Map tab; compatible Waze-on-Cluster and `cluster-render` installations are required. The map appears in the centre window.

The Settings tab has independent switches for the clock, battery gauge, and engine/oil temperatures. Readings are read-only. A value appears as `--` when the car or renderer has not supplied it. Demo values and automatic startup are off by default. Select **BMW's original display** to remove the overlay.

Version 1.8.2 compares the measured G05 y=646 boundary against the previous 590px safe-area control, with live fuel/oil bars or temperature readouts placed in the extra band. The OEM BMW bottom strip is preserved. This geometry comes from a separate app tested on a G05 X5 xDrive45e; these updated drawings still need verification on the owner's car. Version 1.8.1 separated widget placement from background coverage. Version 1.8.0 removed app widgets from the lower reserved row. Version 1.7.0 added compact renderer sheets and position checks around BMW and M-car areas.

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
