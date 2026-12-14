import { dispatch } from './workflow-controller.js';
export function mountUI(root, catalog) {
  if (!root) throw Object.assign(new Error('Missing root'),{code:'ui_failed'});
  let state={phase:'choose_city',baseline:null,scenario:null,selectedYear:null,comparison:false,error:null};
  let formValues=null;
  const dependencies={readDataset:id=>catalog.find(c=>c.cityId===id)?.readDataset(id)};
  const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
  const render=()=>{
    root.replaceChildren(el('h1','MetroSim'),el('p','Implementation preview — 3D viewer pending.'));
    if(state.error) {const p=el('p',state.error.message);p.setAttribute('role','alert');root.append(p);}
    if(state.phase==='choose_city'){
      root.append(el('h2','Choose City'));
      for(const city of catalog){const button=el('button',city.label);button.onclick=()=>{state=dispatch(state,{type:'selectCity',cityId:city.cityId},dependencies).state;render();};root.append(button);}
    }else if(state.baseline){
      const b=state.baseline, buildings=b.features.filter(f=>f.kind==='building');
      root.append(el('h2',state.phase==='results'?'Results Explorer':'Scenario Setup'),el('p',`Baseline ${b.baselineYear}: ${buildings.length} buildings, ${buildings.filter(f=>f.estimatedHeight).length} estimated heights.`),el('p',b.attribution),el('p','Future changes are possible scenarios, not guaranteed predictions.'));
      for(const warning of b.warnings)root.append(el('p',warning));
      if(state.phase==='scenario_setup'){
        const form=el('form');form.noValidate=true;
        const field=(label,name,value,readOnly=false)=>{const l=el('label',label+' '),input=el('input');input.type='number';input.name=name;input.value=value;input.step='any';input.readOnly=readOnly;l.append(input);form.append(l);return input;};
        const start=field('Start year','startYear',b.baselineYear,true),end=field('End year','endYear',formValues?.endYear??b.baselineYear+2),rate=field('Growth rate (%)','growthRate',formValues?.growthRate??5);
        const submit=el('button','Run Simulation');submit.type='submit';form.append(submit);form.onsubmit=e=>{e.preventDefault();formValues={startYear:start.valueAsNumber,endYear:end.valueAsNumber,growthRate:rate.valueAsNumber};state=dispatch(state,{type:'run',settings:formValues},dependencies).state;render();};root.append(form);
      }else if(state.scenario){
        const table=el('table'),head=el('tr');for(const name of ['Year','Existing','Simulated','Total buildings','Density / km²','Capacity note'])head.append(el('th',name));table.append(head);
        for(const y of state.scenario.years){const row=el('tr');for(const value of [y.year,buildings.length,y.simulatedBuildings.length,y.buildingCount,y.density.toFixed(2),y.capacityNotice??''])row.append(el('td',String(value)));table.append(row);}root.append(table);
      }
    }
  };
  render(); return {root};
}
