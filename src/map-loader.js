const error = (code, message) => Object.assign(new Error(message), { code });
const invalid = message => { throw error('invalid_dataset', message); };
const finite = n => typeof n === 'number' && Number.isFinite(n);
const point = p => Array.isArray(p) && p.length === 2 && p.every(finite);
const ring = r => Array.isArray(r) && r.length >= 4 && r.every(point) && r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1] && Math.abs(r.slice(0,-1).reduce((a,p,i)=>a+p[0]*r[i+1][1]-p[1]*r[i+1][0],0))>0;
export function loadMap(cityId, readDataset) {
  let raw;
  try { raw = readDataset(cityId); } catch { throw error('import_failed', 'Could not read the selected dataset.'); }
  if (!raw) throw error('import_failed', 'Selected dataset is unavailable.');
  if (typeof cityId !== 'string' || !cityId.trim() || raw.cityId !== cityId || !Number.isInteger(raw.baselineYear) || typeof raw.attribution !== 'string' || !raw.attribution.trim() || !Array.isArray(raw.features) || !Array.isArray(raw.bounds) || raw.bounds.length !== 4 || !raw.bounds.every(finite)) invalid('Invalid dataset metadata.');
  if (raw.coordinateSystem !== 'local-m') invalid('This slice requires a normalized local-m dataset; WGS84 projection is pending.');
  const [x0,y0,x1,y1] = raw.bounds;
  if (x1<=x0 || y1<=y0 || x1-x0>2000 || y1-y0>2000) invalid('Dataset bounds exceed the supported area.');
  if (raw.features.length>5000 || raw.features.filter(f=>f?.kind==='building').length>2000) invalid('Dataset exceeds feature limits.');
  const ids=new Set(), features=[], warnings=[];
  for (const f of raw.features) {
    if (typeof f?.id!=='string' || !f.id.trim() || ids.has(f.id)) invalid('Missing or duplicate feature identity.');
    ids.add(f.id);
    const g=f.geometry;
    const valid=f.kind==='road' ? g?.type==='LineString' && Array.isArray(g.coordinates) && g.coordinates.length>=2 && g.coordinates.every(point) : ['building','land'].includes(f.kind) && g?.type==='Polygon' && Array.isArray(g.coordinates) && g.coordinates.length>0 && g.coordinates.every(ring);
    const coords=valid?(f.kind==='road'?g.coordinates:g.coordinates.flat()):[];
    if (!valid || !coords.every(([x,y])=>x>=x0&&x<=x1&&y>=y0&&y<=y1)) { warnings.push('Skipped unsupported or malformed feature '+f.id); continue; }
    const normalized={...structuredClone(f),provenance:'existing'};
    if (f.kind==='building') { normalized.estimatedHeight=!(finite(f.height)&&f.height>0); normalized.height=normalized.estimatedHeight?10:f.height; }
    features.push(normalized);
  }
  if (!features.some(f=>f.kind==='building')) invalid('Dataset has no usable buildings.');
  return {cityId,baselineYear:raw.baselineYear,attribution:raw.attribution,coordinateSystem:'local-m',bounds:[...raw.bounds],features,warnings};
}
