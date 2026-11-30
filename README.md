# X5 Drive — BMW X5 xDrive45e · iDrive 7

**X5 Drive** is a small MGU Store app for the BMW X5 xDrive45e. It adds a configurable speed display and a private trip summary while leaving BMW's driving, braking, steering, lighting and camera systems alone.

> Unofficial community software. It is not made, approved or supported by BMW. X5 Drive is an auxiliary centre-screen display; keep the factory instrument cluster and all road attention. Set up and test the app while parked.

## What it does

- Three speed layouts: sport dial, classic needle and large digital.
- Four restrained colour themes, km/h or mph, and a selectable dial scale.
- A compact trip log: distance, moving time, top speed and up to ten completed drives.
- Optional hybrid charge figures from the X5's battery control unit. The app sends only a read-only UDS `ReadDataByIdentifier` request for DID `DDBC`, at most once a minute while the app is visible. If the unit does not answer, the battery panel remains unavailable.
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

The open-source MGU app kit has an X5 45e battery-read configuration for the same MGU firmware family. The dashboard uses the same read-only vehicle speed signal. **This project has not yet been installed or exercised on the owner's physical vehicle.** Desktop build and preview checks cannot verify the car's live SOME/IP/UDS responses, MGU Store build, screen scaling or autostart behavior. Keep the stock speedometer visible until an on-car check is complete.

## Install through MGU Store

1. In MGU Store, add the upstream source `cauliflowermossgrape/idrive7-apps` and refresh it.
2. Install the **GPU renderer** component `idrive7-renderd` (version 2.1.15 or newer). X5 Drive declares this component so its full-screen layout can use the renderer; its software fallback remains available.
3. Add this repository as a source: `ahmad-abuzeineh/x5-mgu-companion`, branch `main`, then refresh the source.
4. Select **X5 Drive** and install it. MGU Store builds the OAP package on the head unit using that unit's own BMW SDK donor; follow any dependency prompts it shows.
5. Open the **X5 Drive** tile. Set the speed unit and appearance while parked. Trip tracking starts with the app platform; the battery reading starts only while the screen is open.

The repository intentionally does not contain BMW's proprietary OAP SDK or an app package built from someone else's donor. A desktop preview is not an installable `.mgu` package. MGU Store's on-unit build is the supported install path for this source.

## Optional desktop preview

With Python 3.12 and Node.js installed:

```sh
python kit/tools/build.py --preview-only x5_drive
node kit/tools/preview.js dist/x5_drive preview wait=6 render BTN_PAGE render BTN_PAGE render
node tests/test_trip.js
```

`--preview-only` creates a software-rendered development build without BMW's SDK; it cannot be installed in the car. GitHub Actions runs the trip accounting checks and builds/renders this preview on pushes and pull requests.

## Known limits and excluded integrations

- **Waze:** continue using it through Apple CarPlay. X5 Drive does not mirror a phone map into the MGU or alter the instrument cluster/HUD.
- **360° cameras / dashcam:** the MGU app cannot tap the car's AVB camera stream. BMW's Drive Recorder service also needs its own coding and signed BMW provisioning. Having surround-view cameras or a jailbroken MGU alone does not confirm that service is enabled, so camera recording is not advertised or bundled.
- **Cabin and exterior lights:** no body-control writes are made. Interior light control is a separate, model-dependent integration; exterior light control is excluded.
- **HUD:** X5 Drive does not modify HUD or cluster coding. A third-party cluster overlay would need a separate compatibility test on this exact car and firmware.
- **YouTube/video:** no video player is included. Keep video playback out of the driving workflow; any parked-only media app should be installed and reviewed separately.

## Safety, privacy and removal

X5 Drive declares read access to vehicle speed and the MGU's diagnostic transport. Its only diagnostic request is the battery percentage read described above; it does not send coding, actuator, fault-clear or other write services. No system partition, coding, signed provisioning or camera service is changed.

The MGU stores the current trip and the latest ten completed trips locally under the app's own data directory. To remove the app, use MGU Store's **Remove** action. The trip file is removed with the app's data. An MGU firmware update or a change in the Store's donor SDK may require rebuilding or a new compatibility check.

## Development and licensing

The MGU Store catalog and the app manifest are `mgu-repo.json` and `apps/x5_drive/app.json`. The app source is `apps/x5_drive/main.js` with trip accounting in `apps/x5_drive/trip.js`. The `kit/` build/runtime files retain their upstream MIT notice (`UPSTREAM-MIT-LICENSE`); app code is MIT-licensed in `LICENSE`.

## Version history

- **1.0.0** — Initial ID7 source package: three speed layouts, four themes, local trip summaries and optional low-rate read-only hybrid charge display.

