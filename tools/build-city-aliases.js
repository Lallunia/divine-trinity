// Build the optional city-search index against the exact published TSV. See data/README.md.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { createInterface } = require('node:readline');
const archivedCities = require('all-the-cities');

const dataDir = path.resolve(__dirname, '../data');
const languages = new Set(['en', 'sv', 'th', 'zh', 'abbr']);

function archivedKey(country, name, latitude, longitude, population) {
  return [country, name, latitude, longitude, population].join('\t');
}

function readBase() {
  const raw = fs.readFileSync(path.join(dataDir, 'cities.tsv'));
  const rows = raw.toString('utf8').trimEnd().split(/\r?\n/).slice(1);
  const archived = new Map();
  for (const city of archivedCities) {
    const [lon, lat] = city.loc.coordinates;
    const key = archivedKey(city.country, city.name, lat.toFixed(3), lon.toFixed(3), city.population);
    // A duplicated archived key is ambiguous. Fail the build if a base city uses it.
    archived.set(key, archived.has(key) ? null : String(city.cityId));
  }
  const byId = new Map();
  for (const [index, row] of rows.entries()) {
    const [name, alt, country, latitude, longitude, , population] = row.split('\t');
    const id = archived.get(archivedKey(country, name, latitude, longitude, population));
    if (!id || byId.has(id)) throw Error(`Cannot resolve a unique original GeoNames ID for base row ${index}: ${name}, ${country}`);
    const baseNames = new Set([name, ...alt.split(',')].map(fold));
    byId.set(id, { index, name, country, baseNames, aliases: new Map(), region: '', district: '', current: false });
  }
  return { byId, sha256: createHash('sha256').update(raw).digest('hex') };
}

function fold(name) {
  return name.trim().normalize('NFC').toLowerCase();
}

function addAlias(place, value) {
  const alias = value.trim().normalize('NFC');
  const key = fold(alias);
  if (key && !place.baseNames.has(key) && !place.aliases.has(key)) place.aliases.set(key, alias);
}

function lines(file) {
  return createInterface({ input: fs.createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
}

async function subdivisionNames(file) {
  const names = new Map();
  for await (const line of lines(file)) {
    const [code, name] = line.split('\t');
    if (name) names.set(code, name);
  }
  return names;
}

async function build(cityFile, regionFile, districtFile, aliasFile) {
  const { byId, sha256 } = readBase();
  const [regions, districts] = await Promise.all([subdivisionNames(regionFile), subdivisionNames(districtFile)]);
  const labels = new Map();
  for await (const line of lines(cityFile)) {
    const [id, name, ascii, , , , featureClass, , country, , admin1, admin2] = line.split('\t');
    const place = byId.get(id);
    if (!place || country !== place.country || featureClass !== 'P') continue;
    place.current = true;
    place.region = regions.get(`${country}.${admin1}`) || '';
    place.district = districts.get(`${country}.${admin1}.${admin2}`) || '';
    place.label = [country, fold(place.name), place.region].join('\t');
    labels.set(place.label, (labels.get(place.label) || 0) + 1);
    addAlias(place, name);
    addAlias(place, ascii);
  }
  for await (const line of lines(aliasFile)) {
    const [, id, tag, alias, , , colloquial, historic, , end] = line.split('\t');
    const place = byId.get(id);
    if (!place?.current || !alias || colloquial === '1' || historic === '1' || end) continue;
    const lang = tag.toLowerCase().split('-')[0];
    if (!languages.has(lang)) continue;
    addAlias(place, alias);
    // Chinese place names often appear with and without the municipality suffix 市.
    if (lang === 'zh' && ['CN', 'TW'].includes(place.country) && /^\p{Script=Han}{2,}市$/u.test(alias)) {
      addAlias(place, alias.slice(0, -1));
    }
  }
  const places = {};
  const totals = { base: byId.size, current: 0, withRegion: 0, withDistrict: 0, withAliases: 0, aliases: 0 };
  for (const place of byId.values()) {
    if (place.current) totals.current++;
    const entry = {};
    let regionLabel = place.region;
    if (labels.get(place.label) > 1 && place.district && place.district !== place.region) {
      regionLabel = place.region ? `${place.region} (${place.district})` : place.district;
      totals.withDistrict++;
    }
    if (regionLabel) {
      entry.region = regionLabel;
      totals.withRegion++;
    }
    if (place.aliases.size) {
      entry.aliases = [...place.aliases.values()].sort();
      totals.withAliases++;
      totals.aliases += entry.aliases.length;
    }
    if (entry.region || entry.aliases) places[place.index] = entry;
  }
  if (!totals.withRegion || !totals.withAliases) throw Error('Empty region or alias input');
  const out = { version: 1, rowCount: byId.size, baseSha256: sha256, places };
  const target = path.join(dataDir, 'city-aliases.json');
  const temporary = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(out) + '\n');
  fs.renameSync(temporary, target);
  console.log(totals);
}

if (process.argv.length !== 6) {
  console.error('Usage: node tools/build-city-aliases.js cities1000.txt admin1CodesASCII.txt admin2Codes.txt alternateNamesV2.txt');
  process.exitCode = 1;
} else {
  build(...process.argv.slice(2)).catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
