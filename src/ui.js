import { dispatch } from './workflow-controller.js';
import { loadMap } from './map-loader.js';
export function mountUI(root, catalog) {
  if (!root) throw Object.assign(new Error('Missing root'),{code:'ui_failed'});
  let state={phase:'choose_city',baseline:null,scenario:null,selectedYear:null,comparison:false,error:null};
  const dependencies={readDataset:id=>catalog.find(c=>c.cityId===id)?.readDataset(id),loadMap};
  const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
  const render=()=>{
    root.replaceChildren(el('h1','MetroSim'),el('p','Implementation preview — 3D viewer pending.'));
    if(state.error) {const p=el('p',state.error.message);p.setAttribute('role','alert');root.append(p);}
    if(state.phase==='choose_city'){
      root.append(el('h2','Choose City'));
      for(const city of catalog){const button=el('button',city.label);button.onclick=()=>{state=dispatch(state,{type:'selectCity',cityId:city.cityId},dependencies).state;render();};root.append(button);}
    }else if(state.baseline){
      const b=state.baseline, buildings=b.features.filter(f=>f.kind==='building');
      root.append(el('h2','Scenario Setup'),el('p',`Baseline ${b.baselineYear}: ${buildings.length} buildings, ${buildings.filter(f=>f.estimatedHeight).length} estimated heights.`),el('p',b.attribution),el('p','Future changes are possible scenarios, not guaranteed predictions.'));
      for(const warning of b.warnings)root.append(el('p',warning));
    }
  };
  render(); return {root};
}
