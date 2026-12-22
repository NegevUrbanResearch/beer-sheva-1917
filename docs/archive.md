# Inspect the research archive

The [Serai study](serai.md) uses the five native Library of Congress TIFFs ending in 00132u and 00135u through 00138u, plus Australian War Memorial B02016. [Folder 01](https://drive.google.com/drive/folders/14_Ra4iioQKZDSLhm02mIqmBo4CaE0uUl) holds the originals. The [manifest](../data/manifest.tsv) gives the source URLs, byte sizes and SHA-256 hashes. [Folder 06](https://drive.google.com/drive/folders/1evYcHDsKa_Xr6nALc2HkdNXv0z-YC5qg) holds the [Serai comparisons and measurements](https://drive.google.com/file/d/1uupQQUbchp7G8c2HYJh10VJr-5tNvcB8/view) for local revision `c41cc97`.

The [mosque to market folder](https://drive.google.com/drive/folders/15e8DxjZYBaMLAg_r8RXnHa3X8qVGOjL_) contains the fixed-camera palace study, paired walks, source notes and measurement files. Read the [walk report](walk.md) for the assumptions. Keep the archive comparisons private.

The [December study folder](https://drive.google.com/drive/folders/1swlf3tXBCS4vNDD37U99PBeo_HwiJAiW) contains the new photographs in comparison views, the alignment measurements, and the Mandate research packet. The 14 added source files are in [Historical maps and photographs](https://drive.google.com/drive/folders/14_Ra4iioQKZDSLhm02mIqmBo4CaE0uUl). The [alignment study](alignment.md) identifies duplicate exposures. The Mandate packet carries its own provenance table for page extracts.

## Open the data in QGIS

1. Load [preservation.geojson](../data/preservation.geojson) and [landmarks.geojson](../data/landmarks.geojson) as vector layers. Both use WGS 84 longitude and latitude. Set the project to Israel 1993 / Israeli TM Grid, EPSG:2039, for distances in metres.
2. Group preservation points by `category`. Read the original `raw_date` and card number before interpreting a point. The [municipal preservation catalogue](https://data.gov.il/api/3/action/package_show?id=buildings-preservation-br7) includes records outside the Old City.
3. Load the Copernicus GeoTIFF from `archives` as a raster. The N31 E034 tile supplies regional relief. It measures modern surface elevations, including buildings and vegetation. Use historical contours and photographs for the old wadi, embankments, and ground beneath buildings.
4. Open `archives/survey.jpg` in the QGIS Georeferencer. It has a north arrow and metre scale. Keep the original unchanged. The [registration report](registration.md) gives the current transform and residuals.

## Interpret the point layers

The [manifest](../data/manifest.tsv) gives the exact municipal API queries. Each feature carries the source filename and the original row identifier. These point layers contain no building outlines.

| Source | Selection | Meaning |
| --- | --- | --- |
| `preservation.json` | Keep every row whose year contains `1900`. Preserve the original label. | Of 1,002 rows, 55 say 1900–1918 exactly, six add notes, two say 1900–1908, and one says 1900–19189. Keep the malformed date unresolved. |
| `buildings.json` | Use rows 18526, 18639, and 22453 from the 26,350-row snapshot. | The station, Negev Museum, and Abraham's Well visitor centre are modern search locations. The visitor centre point does not locate a historical well mouth. |

The preservation file contains 609 blank date fields. The selected 64 records include repeated card numbers and extend through 1918. They cannot count surviving Ottoman buildings. Both [modern building](https://data.gov.il/api/3/action/package_show?id=buildings-br7) and preservation polygon requests returned HTTP 403. The [road records](https://data.gov.il/api/3/action/datastore_search?resource_id=a50b5e05-970c-4847-a18b-ec446f2c9642&limit=1) describe the modern network.

## Check a revised alignment

Use the station and museum points to find the structures. Identify stable physical corners on source imagery before assigning control points. Spread controls around the sheet. Reserve independent features on both sides of the fold for checking the result. Record the pixel coordinates, target coordinates, source dates, transformation, and errors in metres. Never fit the map to all the same points used to evaluate it.

Compare the result with the aerial and the undeveloped Gershon plot. Trace road corridors first. Keep an unknown plot empty in the evidence layer until a source resolves it. For every proposed feature, record the date interval, source page or accession, and separate confidence for location, outline, height, and appearance.

## Verify downloaded files

Run this PowerShell command in the repository root. It checks every indexed file and stops on a missing or changed download.

```powershell
$files = Import-Csv data/manifest.tsv -Delimiter "`t"
foreach ($file in $files) {
    $path = Join-Path archives $file.file
    $hash = Get-FileHash -LiteralPath $path -Algorithm SHA256 -ErrorAction Stop
    if ($hash.Hash -ne $file.sha256) { throw "Changed file $path" }
}
"Verified $($files.Count) files"
```

On a fresh clone, create `archives` and save the manifest's `source_url` entries under their listed filenames. Live municipal queries can change. Preserve new snapshots separately if their hashes differ.

## Reuse

The downloads are local research copies. Check each [archive record](evidence.md) before publishing images. The Australian War Memorial files are screen previews. The Library of Congress lists no known publication restrictions for the Matson well image. Check the [Copernicus terms and attribution](https://registry.opendata.aws/copernicus-dem/) before distributing terrain. The city catalogues use `other-open`. Confirm their precise terms before publishing the derived points. No blanket license covers this collection.
