const error = (code,message) => Object.assign(new Error(message),{code});
const finite = n => typeof n==='number' && Number.isFinite(n);
export function validateSettings(baseline, settings) {
  const b=baseline?.bounds;
  if (!baseline || baseline.coordinateSystem!=='local-m' || !Number.isInteger(baseline.baselineYear) || !Array.isArray(b) || b.length!==4 || !b.every(finite) || b[2]<=b[0] || b[3]<=b[1] || b[2]-b[0]>2000 || b[3]-b[1]>2000 || !Array.isArray(baseline.features) || baseline.features.length>5000) throw error('invalid_dataset','Invalid normalized baseline.');
  const count=baseline.features.filter(f=>f.kind==='building').length;
  if (count<1 || count>2000) throw error('invalid_dataset','Invalid baseline building count.');
  if (!settings || !Number.isInteger(settings.startYear) || !Number.isInteger(settings.endYear) || settings.startYear!==baseline.baselineYear || settings.endYear<=settings.startYear || settings.endYear-settings.startYear>50 || !finite(settings.growthRate) || settings.growthRate<0 || settings.growthRate>5) throw error('invalid_settings','Use the baseline start year, a forward horizon of 1–50 years and a growth rate of 0–5%.');
  return {...settings};
}
const edges=ring=>ring.slice(0,-1).map((p,i)=>[p,ring[i+1]]);
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const on=(a,b,p)=>cross(a,b,p)===0 && p[0]>=Math.min(a[0],b[0]) && p[0]<=Math.max(a[0],b[0]) && p[1]>=Math.min(a[1],b[1]) && p[1]<=Math.max(a[1],b[1]);
function intersects(a,b,c,d) {const u=cross(a,b,c),v=cross(a,b,d),w=cross(c,d,a),z=cross(c,d,b);return (u*v<0&&w*z<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
function insideRing(p,ring) {let inside=false;for(const [a,b] of edges(ring)){if(on(a,b,p))return true;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
const insidePolygon=(p,rings)=>insideRing(p,rings[0])&&!rings.slice(1).some(r=>insideRing(p,r));
const square=(x,y)=>[[x,y],[x+10,y],[x+10,y+10],[x,y+10],[x,y]];
const box=ring=>ring.reduce((b,[x,y])=>[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)],[Infinity,Infinity,-Infinity,-Infinity]);
const boxOverlap=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
function crossesRing(q,r){return edges(q).some(([a,b])=>edges(r).some(([c,d])=>intersects(a,b,c,d)));}
function overlapsPolygon(q,rings){return q.slice(0,-1).some(p=>insidePolygon(p,rings))||rings.some(r=>r.slice(0,-1).some(p=>insideRing(p,q))||crossesRing(q,r));}
function withinLand(q,rings){
  // Conservative containment: the footprint must not touch or cross a land boundary.
  return q.slice(0,-1).every(p=>insidePolygon(p,rings))&&!rings.some(r=>crossesRing(q,r)||r.slice(0,-1).some(p=>insideRing(p,q)));
}
function pointSegmentSq(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy,t=len?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/len)):0;return (p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;}
function roadTooClose(q,a,b){if(insideRing(a,q)||insideRing(b,q))return true;return edges(q).some(([c,d])=>intersects(a,b,c,d)||Math.min(pointSegmentSq(c,a,b),pointSegmentSq(d,a,b),pointSegmentSq(a,c,d),pointSegmentSq(b,c,d))<25);}
function demandFunction(count,rate){
  // Treat the decimal representation of the entered percentage exactly, avoiding integer-threshold rounding.
  const [mantissa,exponent='0']=String(rate).toLowerCase().split('e');
  const [whole,fraction='']=mantissa.split('.');const scale=fraction.length-Number(exponent)+2;
  let numerator=BigInt(whole+fraction),denominator=1n;
  if(scale>=0)denominator=10n**BigInt(scale);else numerator*=10n**BigInt(-scale);
  const base=denominator+numerator;
  return t=>Number(BigInt(count)*(base**BigInt(t)-denominator**BigInt(t))/(denominator**BigInt(t)));
}
export function runScenario(baseline, settings) {
  const validated=validateSettings(baseline,settings);
  try {
    const [x0,y0,x1,y1]=baseline.bounds, area=(x1-x0)*(y1-y0)/1e6;
    const buildings=baseline.features.filter(f=>f.kind==='building').map(f=>({rings:f.geometry.coordinates,bounds:box(f.geometry.coordinates[0])}));
    const lands=baseline.features.filter(f=>f.kind==='land'&&['residential','commercial','mixed-use'].includes(f.landUse)).map(f=>({rings:f.geometry.coordinates,bounds:box(f.geometry.coordinates[0])}));
    const roads=baseline.features.filter(f=>f.kind==='road').flatMap(f=>f.geometry.coordinates.slice(0,-1).map((a,i)=>[a,f.geometry.coordinates[i+1]]));
    const occupied=new Set(baseline.features.map(f=>f.id)), candidates=[];
    const demand=demandFunction(buildings.length,validated.growthRate), horizon=validated.endYear-validated.startYear;
    const target=Math.min(10000,demand(horizon));let nextId=0;
    // Grid is anchored to the dataset lower-left and ordered by x then y. Cells are 20 m apart.
    outer:for(let x=x0;x+10<=x1;x+=20)for(let y=y0;y+10<=y1;y+=20){
      if(candidates.length>=target)break outer;
      const q=square(x,y),bounds=[x,y,x+10,y+10];
      if(!lands.some(l=>boxOverlap(bounds,l.bounds)&&withinLand(q,l.rings)))continue;
      if(buildings.some(b=>boxOverlap(bounds,b.bounds)&&overlapsPolygon(q,b.rings)))continue;
      if(roads.some(([a,b])=>roadTooClose(q,a,b)))continue;
      let id;do{id='sim-'+nextId++;}while(occupied.has(id));occupied.add(id);
      candidates.push({id,kind:'building',provenance:'simulated',geometry:{type:'Polygon',coordinates:[q]},height:10,estimatedHeight:false});
    }
    const years=[];for(let t=0;t<=horizon;t++){const wanted=demand(t),n=Math.min(wanted,candidates.length),buildingCount=buildings.length+n;years.push({year:validated.startYear+t,simulatedBuildings:candidates.slice(0,n),buildingCount,density:buildingCount/area,capacityNotice:n<wanted?'Available development capacity is below modeled demand.':null});}
    return {baseline,settings:validated,years};
  }catch(e){throw error('simulation_failed',e?.message||'Scenario generation failed.');}
}
