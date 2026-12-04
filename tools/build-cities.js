/* Rebuild data/cities.tsv:  npm i --no-save all-the-cities geo-tz && node tools/build-cities.js 5000 data/cities.tsv */
const cities = require('all-the-cities'); const {find} = require('geo-tz/all'); // full history, not the merged 1970 zones
const MIN = +process.argv[2] || 5000;
const list = cities.filter(c => c.population >= MIN || (['SE','TH'].includes(c.country) && c.population >= 1000));
const tzs = [], tzi = {}; const rows = [];
list.sort((a,b) => b.population - a.population);
for(const c of list){ const [lon, lat] = c.loc.coordinates; const tz = find(lat, lon)[0] || 'UTC';
  if(!(tz in tzi)){ tzi[tz] = tzs.length; tzs.push(tz); }
  const alt = (c.altName||'').split(',').filter(a => a && a !== c.name).slice(0,2).join(',');
  rows.push([c.name, alt, c.country, lat.toFixed(3), lon.toFixed(3), tzi[tz], c.population].join('\t')); }
require('fs').writeFileSync(process.argv[3], tzs.join('\t') + '\n' + rows.join('\n'));
console.log(rows.length);
