# X5 Cluster

**X5 Cluster** is a community MGU Store app for the driver's instrument cluster on BMW iDrive 7. It is derived from [bimmer-lab/apps Cluster Themes](https://github.com/bimmer-lab/apps/tree/main/apps/cluster_themes), with an X5-focused app identity and calm defaults. The original project is MIT-licensed; see `LICENSE` and `NOTICE`.

It offers thirteen cluster designs, including Minimal, Cruise, Sport, GT3 and M. The defaults are Minimal, metric units and a clear BMW bottom strip; automatic changes with drive mode are off. The center screen shows four simple sections for appearance, readouts, map and settings; the drawing appears on the driver's cluster.

## Requirements

- BMW MGU / iDrive 7 and the community MGU Store.
- `cluster-render` installed from the `robertnisipeanu/idrive-apps` Store source.
- This repo added as an MGU Store source. The Store builds the app on the head unit using its own SDK donor.

Install steps and the X5-specific compatibility notes are in [`CLUSTER-SETUP.ar.md`](../../CLUSTER-SETUP.ar.md).

## Compatibility status

The upstream Cluster Themes app reports an in-car test on a 2020 X3 M40i. This X5-specific fork has not yet been verified on the owner's 2022 X5 xDrive45e. The high-voltage hybrid battery readout and BMW warning visibility over custom themes remain unverified on that vehicle. Treat displayed values as supplementary, and choose **Off (BMW's own cluster)** to restore the stock cluster view.

## Build

```sh
python kit/tools/build.py --preview-only x5_cluster_themes
```

The preview build does not include BMW's proprietary SDK and cannot be installed. MGU Store performs the installable build on the unit.
