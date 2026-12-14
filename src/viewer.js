import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const error=(code,message)=>Object.assign(new Error(message),{code});
const finite=Number.isFinite;

function createView(container){
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xe7ebef);
  const camera=new THREE.PerspectiveCamera(45,1,0.1,20000);
  camera.position.set(300,350,450);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.maxPolarAngle=Math.PI/2-0.02;
  controls.minDistance=10;
  controls.maxDistance=10000;
  const city=new THREE.Group();
  scene.add(city,new THREE.HemisphereLight(0xffffff,0x8b969f,2));
  const sun=new THREE.DirectionalLight(0xffffff,2);
  sun.position.set(300,600,200);scene.add(sun);
  container.replaceChildren(renderer.domElement);
  renderer.domElement.style.display='block';
  const draw=()=>renderer.render(scene,camera);
  const resize=()=>{
    const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);
    renderer.setSize(w,h);
    camera.aspect=w/h;camera.updateProjectionMatrix();draw();
  };
  const observer=new ResizeObserver(resize);
  observer.observe(container);
  controls.addEventListener('change',draw);
  return {container,renderer,scene,camera,controls,city,draw,resize,observer,baseline:null,comparison:false};
}
function clearCity(group){
  const geometries=new Set(),materials=new Set();
  group.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
  group.clear();
  for(const g of geometries)g.dispose();
  for(const m of materials)m.dispose();
}
function buildCity(baseline,snapshot){
  const [x0,y0,x1,y1]=baseline.bounds,cx=(x0+x1)/2,cy=(y0+y1)/2;
  const width=x1-x0,depth=y1-y0;
  const group=new THREE.Group();
  const floor=new THREE.Mesh(new THREE.BoxGeometry(width,1,depth),new THREE.MeshStandardMaterial({color:0xcbd4cb}));
  floor.position.y=-0.5;group.add(floor);
  const roadMaterial=new THREE.MeshStandardMaterial({color:0x77818a});
  const existingMaterial=new THREE.MeshStandardMaterial({color:0x748a9b});
  const estimatedMaterial=new THREE.MeshStandardMaterial({color:0xa6b5c1});
  const simulatedMaterial=new THREE.MeshStandardMaterial({color:0xe09b39});
  const features=[...baseline.features,...(snapshot?.simulatedBuildings??[])];
  for(const f of features){
    if(f.kind==='road'){
      const pts=f.geometry.coordinates;
      for(let i=1;i<pts.length;i++){
        const [ax,ay]=pts[i-1],[bx,by]=pts[i],length=Math.hypot(bx-ax,by-ay);
        if(!length)continue;
        const road=new THREE.Mesh(new THREE.BoxGeometry(length,0.15,5),roadMaterial);
        road.position.set((ax+bx)/2-cx,0.09,(ay+by)/2-cy);
        road.rotation.y=-Math.atan2(by-ay,bx-ax);group.add(road);
      }
    }
    if(f.kind==='building'){
      // Classroom prototype: rectangular bounding boxes, not detailed extruded footprints.
      const ring=f.geometry.coordinates[0],xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
      const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
      const mat=f.provenance==='simulated'?simulatedMaterial:f.estimatedHeight?estimatedMaterial:existingMaterial;
      const block=new THREE.Mesh(new THREE.BoxGeometry(maxX-minX,f.height,maxY-minY),mat);
      block.position.set((minX+maxX)/2-cx,f.height/2,(minY+maxY)/2-cy);group.add(block);
    }
  }
  // Dispose unused shared materials too.
  const used=new Set();group.traverse(o=>{if(o.material)used.add(o.material);});
  for(const m of [roadMaterial,existingMaterial,estimatedMaterial,simulatedMaterial])if(!used.has(m))m.dispose();
  return group;
}
export function renderScene(container,scene,previousView=null){
  const baseline=scene?.baseline,b=baseline?.bounds;
  if(!container||!Array.isArray(b)||b.length!==4||!b.every(finite)||b[2]<=b[0]||b[3]<=b[1]||!Array.isArray(baseline.features)||typeof scene.comparison!=='boolean')throw error('invalid_scene','A valid baseline and viewer container are required.');
  try{
    const view=previousView?.container===container?previousView:createView(container);
    const compare=scene.comparison&&!!scene.snapshot;
    const width=b[2]-b[0],depth=b[3]-b[1],span=Math.max(width,depth);
    clearCity(view.city);
    if(compare){
      const left=buildCity(baseline,null),right=buildCity(baseline,scene.snapshot);
      left.position.x=-width*0.57;right.position.x=width*0.57;
      view.city.add(left,right);
    }else view.city.add(buildCity(baseline,scene.snapshot));
    if(view.baseline!==baseline){
      view.controls.target.set(0,0,0);
      const distance=span*(compare?2.4:1.25);
      view.camera.position.set(distance*0.65,distance*0.9,distance);
    }else if(view.comparison!==compare){
      const factor=compare?1.8:1/1.8;
      view.camera.position.sub(view.controls.target).multiplyScalar(factor).add(view.controls.target);
    }
    view.baseline=baseline;view.comparison=compare;
    view.controls.update();view.resize();return view;
  }catch(e){throw error('render_failed',e.message||'Could not render the city.');}
}
export function navigate(view,action){
  if(!view?.camera||!view?.controls||!action||!['zoom','rotate','pan'].includes(action.type))throw error('invalid_camera_action','Invalid camera action.');
  const {camera,controls}=view;
  if(action.type==='zoom'){
    if(!finite(action.delta))throw error('invalid_camera_action','Zoom requires a finite delta.');
    const offset=camera.position.clone().sub(controls.target);
    const length=THREE.MathUtils.clamp(offset.length()*Math.exp(action.delta*0.01),controls.minDistance,controls.maxDistance);
    offset.setLength(length);camera.position.copy(controls.target).add(offset);
  }else{
    if(!finite(action.dx)||!finite(action.dy))throw error('invalid_camera_action','Camera movement requires finite coordinates.');
    if(action.type==='rotate'){
      const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      s.theta-=action.dx*0.01;s.phi=THREE.MathUtils.clamp(s.phi+action.dy*0.01,0.02,controls.maxPolarAngle);
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));
    }else{
      camera.updateMatrixWorld();
      const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);
      const shift=right.multiplyScalar(action.dx).add(up.multiplyScalar(action.dy));
      camera.position.add(shift);controls.target.add(shift);
    }
  }
  controls.update();view.draw();return view;
}
