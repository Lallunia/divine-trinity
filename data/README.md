# Place data

`cities.tsv` lists 49,579 places from the source snapshot (population of at least 5,000, or at least 1,000 in Sweden and Thailand) with latitude, longitude and time zone. It is used to turn a birth place into coordinates and a time zone, entirely in the browser.

- First line: the time-zone names, separated by tabs.
- Each following line gives the name, legacy alternate field, country code, latitude, longitude, time-zone index and population. The 15 populated legacy alternate fields contain additional country codes. Searchable city aliases come from the supplementary index below.

Source: [GeoNames](https://www.geonames.org/) via the `all-the-cities` package, licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Time zones were added with `geo-tz` (timezone-boundary-builder, ODbL). Rebuild with `tools/build-cities.js`.

## City names and regions for birth-place search

`city-aliases.json` adds search names and subdivision labels to the published city list. Entries use zero-based row indices starting after the time-zone header. The file includes the row count and SHA-256 of the entire original TSV so the browser can verify that the two files belong together. Coordinates, population and historical time zones come from the original TSV.

The generator recovers each original GeoNames ID by matching the original country, name, three-decimal coordinates and population in `all-the-cities@3.1.0`. It adds data for IDs that still represent populated places in the original country. It includes the current primary/ASCII names, English, Swedish, Thai and Chinese names in GeoNames, and abbreviations. It excludes names marked historical, colloquial or ended. For Chinese names of cities in China or Taiwan it also indexes the short spelling without 市. Regions use GeoNames first-order subdivisions. When two cities share their name, country and subdivision, the label includes the second-order subdivision when available.

The December 5, 2026 snapshot matches 49,410 of the original 49,579 places to current source records. It supplies 33,490 additional search names across 24,837 places. The remaining 169 places retain their original searchable names. GeoNames coverage of alternate spellings and subdivisions varies by place.

The additional names and labels are adapted from the [GeoNames database exports](https://www.geonames.org/export/) under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). The [GeoNames file descriptions](https://download.geonames.org/export/dump/readme.txt) explain the fields and language tags.

### Rebuild the search index

Run from the site's root with Node.js, npm, curl and unzip. The downloads below are replaced regularly by GeoNames. Reuse an archived copy of the input files to reproduce the same snapshot.

```sh
city_sources=$(mktemp -d)
for file in cities1000.zip admin1CodesASCII.txt admin2Codes.txt alternateNamesV2.zip; do
  curl -fsSL "https://download.geonames.org/export/dump/$file" -o "$city_sources/$file" || exit 1
done
unzip -p "$city_sources/cities1000.zip" cities1000.txt > "$city_sources/cities1000.txt"
unzip -p "$city_sources/alternateNamesV2.zip" alternateNamesV2.txt > "$city_sources/alternateNamesV2.txt"
npm install --prefix "$city_sources" --no-audit --no-fund all-the-cities@3.1.0
NODE_PATH="$city_sources/node_modules" node tools/build-city-aliases.js \
  "$city_sources/cities1000.txt" "$city_sources/admin1CodesASCII.txt" \
  "$city_sources/admin2Codes.txt" "$city_sources/alternateNamesV2.txt"
```

| Input snapshot | SHA-256 |
| --- | --- |
| `cities1000.zip` | `858f77135da6d7d16abeb9b359886d837cd99448a5c9ba108c2e082fd3e61ead` |
| `admin1CodesASCII.txt` | `2e4867f5397acb056ea26377601b57af37cb4c81399770225018e9e439e91ad3` |
| `admin2Codes.txt` | `7777f97cd30112d82330156b68a68fdf5dcc9be5ec4e410577776b7486e4a7da` |
| `alternateNamesV2.zip` | `2044dd5dd212e413a256e3075229aa481bae54b1fb22e98aa9b9fbec99675e57` |
