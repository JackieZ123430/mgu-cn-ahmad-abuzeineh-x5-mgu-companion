# X5 Drive — BMW X5 xDrive45e · iDrive 7

**X5 Drive** is a small MGU Store app for the BMW X5 xDrive45e. It adds a configurable speed display and a private trip summary while leaving BMW's driving, braking, steering, lighting and camera systems alone.

> Unofficial community software. It is not made, approved or supported by BMW. X5 Drive is an auxiliary centre-screen display; keep the factory instrument cluster and all road attention. Set up and test the app while parked.

## What it does

- Ten speed layouts in one settings menu: a modern horizon scale (the default), sport dial, classic needle, large digital, circular ring, sport bar, segmented bar, clean arc, vertical scale and minimal digital.
- Four restrained colour themes, km/h or mph, and a selectable dial scale.
- A compact trip log: distance, moving time, top speed and up to ten completed drives.
- Optional hybrid charge figures from the X5's battery control unit. The app sends only a read-only UDS `ReadDataByIdentifier` request for DID `DDBC`, at most once a minute while the app is visible. If no fresh reading arrives for two minutes, the old value is hidden and marked stale.
- Trip statistics stay in the MGU app's private data directory. The app does not save GPS coordinates, routes, VINs, video or camera images.
- A clearly marked demo mode for the desktop preview. It is off by default and demo samples are never saved as trips.

<p align="center">
  <img src="docs/preview/speed.png" alt="X5 Drive speed screen, desktop preview with DEMO badge" width="100%"><br>
  <sub>Desktop preview with synthetic speed data; the DEMO badge is visible.</sub>
</p>

<p align="center">
  <img src="docs/preview/hybrid.png" alt="X5 Drive hybrid summary, desktop preview" width="100%"><br>
  <sub>Hybrid battery data is unavailable in the desktop preview and is shown as unavailable.</sub>
</p>

## Vehicle and firmware target

The app catalog declares **iDrive 7 (ID7)**. The development target is the owner's **2022 BMW X5 xDrive45e**, MGU `P18_23w44.2-1-3 mgu-high`, shown in the supplied system-information photo. The vehicle's 360° camera and Apple CarPlay/Waze setup do not change the app's signal requirements.

The open-source MGU app kit has an X5 45e battery-read configuration for the same MGU firmware family. The dashboard uses the same read-only vehicle speed signal. The owner has completed an initial in-car check on the target X5: supplied photos show X5 Drive **1.0.2** open with no DEMO badge, the speed screen at **0 km/h** with **62%** battery, plus the Journey and Settings screens. This verifies launch and rendering on this head unit. It does not yet verify the exact battery value against BMW's own display, speed accuracy while moving, saved trips after the ten-minute parked timeout, or autostart after an MGU restart. Keep the stock speedometer visible during further checks.

## Install through MGU Store

1. In MGU Store, add the upstream source `cauliflowermossgrape/idrive7-apps` and refresh it.
2. Add this repository as a source: `ahmad-abuzeineh/x5-mgu-companion`, branch `main`, then refresh the source.
3. Select **X5 Drive** and install it. MGU Store builds the OAP package on the head unit using that unit's own BMW SDK donor; follow any dependency prompts it shows.
4. Open the **X5 Drive** tile. Choose one of the ten speed layouts, the speed unit and appearance while parked. After an update, an earlier saved layout may stay selected; choose **Horizon scale** in Settings to use the new default. A trip starts from one live speed reading of at least 3 km/h; the battery reading starts only while the screen is open.

The red **Stop all** row is a shared MGU kit emergency stop, not an X5 Drive setting. The first press arms it; a second press within five seconds stops the kit apps' work with the car. Press the red resume row once to continue. It does not uninstall apps or erase trip history. X5 Drive honors this stop by pausing battery queries.

### First check in the car

- While parked, open the app and confirm the three pages appear without a `DEMO` badge. Compare the speed and battery figures with the factory displays.
- On Hybrid, `--` or “Waiting for battery data” means no live reading arrived; the app does not guess a value.
- Keep the factory instrument cluster visible. After a normal drive without touching the screen, review the trip summary once parked.
- If the app does not open, share the MGU Store error text or a screen photo; do not send your VIN or SDK files.

The GPU renderer is optional. If it is already installed, X5 Drive can use it for smoother animation; without it, the app falls back to the MGU's software display path. The app does not require an extra system component.

The repository intentionally does not contain BMW's proprietary OAP SDK or an app package built from someone else's donor. A desktop preview is not an installable `.mgu` package. MGU Store's on-unit build is the supported install path for this source.

## Optional desktop preview

With Python 3.12 and Node.js installed:

```sh
python kit/tools/build.py --preview-only x5_drive
node kit/tools/preview.js dist/x5_drive preview wait=6 render BTN_PAGE render BTN_PAGE render
node tests/test_trip.js
node tests/test_format.js
node tests/test_speed_styles.js
node tests/test_readonly_diag.js
node tests/test_battery_view.js
node tests/test_store_manifest.js
```

`--preview-only` creates a software-rendered development build without BMW's SDK; it cannot be installed in the car. GitHub Actions runs the trip accounting and diagnostic-guard checks, then builds and renders this preview on pushes and pull requests.

## Known limits and excluded integrations

- **Waze:** continue using it through Apple CarPlay. X5 Drive does not mirror a phone map into the MGU or alter the instrument cluster/HUD. A separate community app, [Waze HUD](https://github.com/JustAnotherPU/waze-hud), reports a test on one X5 G05 with the same MGU firmware and can show CarPlay map/navigation on the cluster and HUD. It requires a 12.3-inch cluster coded `KI_KOMBI_VARIANT 7`, compatible CarPlay builds, another renderer component and an MGU restart. The author says the route features have not been validated on a drive and the arrow read from the screen can be wrong or late. This is separate from X5 Drive and is not installed or enabled by it.
- **360° cameras / dashcam:** the car's camera picture uses BMW's AVB video path; an ordinary MGU app cannot directly record that stream. BMW's own Drive Recorder is the preferred option when equipped: BMW says OS 7 vehicles need Parking Assistant Plus (`SA 5DN`) and Drive Recorder (`SA 6DR`), or a market-dependent ConnectedDrive upgrade. It records the vehicle surroundings and can export clips to USB. Check **Apps → All apps → Drive Recorder** or the ConnectedDrive Store; having a 360° camera does not by itself confirm that the recorder is enabled. Without BMW's recording service and signed provisioning, X5 Drive does not capture camera video. [BMW Drive Recorder requirements](https://bmw-digital.my.site.com/bmwlt/s/article/Apps-OAP-BMW-Drive-Recorder-Operating-principle-fWDTB) · [BMW activation steps](https://faq.bmwusa.com/s/article/How-do-I-activate-BMW-Drive-Recorder-BWpeE?language=en_US).
- **Exterior lights:** you confirmed that you use the community **Light Show** app. Its guide says each MGU diagnostic light command takes about 100–500 ms and runs sequentially, so selecting many lamps makes the pattern lag; lowering its **Step time** cannot bypass that transport delay. For a simple show, test and select only a few lamps marked **Lit, quiet**, then try **Chase**. Keep the P/zero-speed checks in place and leave the advanced “headlamp modules ignore bus messages” option off. If it says “transport busy,” close other apps that are querying diagnostics. On an X5, several G05 light functions come from BMW data and have not all been tested on this exact car. Use it only in P on private ground, with nobody in front of the vehicle; do not look into the lights. [Light Show guide and limits](https://github.com/NamelsMissing/mgu-apps/blob/main/apps/light_show/README.md).
- **YouTube/video:** RideTube's maintainer reports a test on one X5 xDrive45e G05 with firmware `P18_23w44.2-1-3`, matching the owner's MGU version. It is a separate experimental app, not part of X5 Drive. Its parked gate checks speed only (a reading older than five seconds is treated as driving), so it does not verify P; its video-while-driving setting must stay off. This compatibility report is not a test on the owner's car. [RideTube and its test notes](https://github.com/JustAnotherPU/ridetube).
- **Stricter parked-video option:** [MGU Media Client](https://github.com/leschi/mgu-media-client) hides the picture unless speed is below 1 km/h and the selector is in P; missing or stale vehicle data counts as not parked. It plays from a Jellyfin server. Its optional YouTube AirPlay route is documented as not yet tried in a car, and this project has not been checked on the owner's X5. It is a candidate to evaluate if a P-only video gate matters more than direct YouTube playback.
- **Cabin lights:** interior light control is a separate, model-dependent integration and is not included.
- **HUD:** X5 Drive does not modify HUD or cluster coding. The Waze HUD project is the separate community option described above; its cluster-coding and CarPlay-build requirements must be checked on this car before considering it.

## Safety, privacy and removal

X5 Drive declares read access to vehicle speed and the MGU's diagnostic transport. Every diagnostic call passes the kit's `ReadOnlyDiag` allow-list; the app only requests UDS `0x22 DDBC` for battery percentage. Write services are blocked before they reach the transport and covered by a test. No system partition, coding, signed provisioning or camera service is changed.

The MGU stores the current trip and the latest ten completed trips locally under the app's own data directory. To remove the app, use MGU Store's **Remove** action. The trip file is removed with the app's data. An MGU firmware update or a change in the Store's donor SDK may require rebuilding or a new compatibility check.

## Development and licensing

The MGU Store catalog and the app manifest are `mgu-repo.json` and `apps/x5_drive/app.json`. The app source is `apps/x5_drive/main.js` with trip accounting in `apps/x5_drive/trip.js`. The `kit/` build/runtime files retain their upstream MIT notice (`UPSTREAM-MIT-LICENSE`); app code is MIT-licensed in `LICENSE`.

## Version history

- **1.0.4** — Add ten selectable speed layouts, make very short trips readable in metres/feet and seconds, accept a single live moving sample when starting a trip, and pause battery polling while the shared MGU Stop all is active. This release needs an in-car update check.
- **1.0.3** — Require two consecutive moving samples before starting a trip, discard unconfirmed starts carried over from older builds, and pause battery polling while the shared MGU Stop all is active. The owner confirmed that 1.0.2 opens on the target car; the 1.0.3 changes still need an in-car update check.
- **1.0.2** — Hide hybrid charge readings after two minutes without an update and add a freshness check plus a simple in-car checklist.
- **1.0.1** — Put the battery query behind the read-only diagnostic allow-list, make the renderer optional, and validate the MGU Store catalog in CI.
- **1.0.0** — Initial ID7 source package: three speed layouts, four themes, local trip summaries and optional low-rate read-only hybrid charge display.

