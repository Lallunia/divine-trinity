# Place data

`cities.tsv` lists about 50,000 places (every place with at least 5,000 inhabitants, plus Swedish and Thai places from 1,000) with latitude, longitude and time zone. It is used to turn a birth place into coordinates and a time zone, entirely in the browser.

- First line: the time-zone names, separated by tabs.
- Every other line: `name`, `other names`, `country code`, `latitude`, `longitude`, `time-zone index`, `population`.

Source: [GeoNames](https://www.geonames.org/) via the `all-the-cities` package, licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Time zones were added with `geo-tz` (timezone-boundary-builder, ODbL). Rebuild with `tools/build-cities.js`.
