import { dispatch } from './workflow-controller.js';
import { renderScene } from './viewer.js';
export function mountUI(root, catalog) {
  if(!root)throw Object.assign(new Error('Missing root'),{code:'ui_failed'});
  let state={phase:'choose_city',baseline:null,scenario:null,selectedYear:null,comparison:false,error:null};
  let formValues=null,view=null;
  const dependencies={readDataset:id=>catalog.find(c=>c.cityId===id)?.readDataset(id)};
  const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
  const viewport=el('div');viewport.className='viewport';
  const renderError=el('p');renderError.className='viewer-error';renderError.setAttribute('role','alert');renderError.hidden=true;
  const act=action=>{state=dispatch(state,action,dependencies).state;};
  const button=(label,action)=>{const b=el('button',label);b.type='button';b.onclick=()=>{act(action);if(action.type==='changeCity')formValues=null;render();};return b;};
  const draw=(snapshot=null)=>{
    try{view=renderScene(viewport,{baseline:state.baseline,snapshot,comparison:state.comparison},view);renderError.hidden=true;}
    catch(e){renderError.textContent='3D view unavailable: '+e.message;renderError.hidden=false;}
  };
  const legend=()=>{
    const l=el('div');l.className='legend';
    for(const [label,color] of [['Existing','#748a9b'],['Estimated height','#a6b5c1'],['Simulated','#e09b39']]){
      const item=el('span'),swatch=el('i');swatch.style.background=color;item.append(swatch,document.createTextNode(label));l.append(item);
    }return l;
  };
  const render=()=>{
    root.replaceChildren(el('h1','MetroSim'),el('p','Classroom prototype · Explore possible urban growth.'));
    const message=el('p',state.error?.message??'');message.setAttribute('role','alert');message.hidden=!state.error;root.append(message);
    if(state.phase==='choose_city'){
      root.append(el('h2','Choose City'));
      for(const city of catalog)root.append(button(city.label,{type:'selectCity',cityId:city.cityId}));
      return;
    }
    if(!state.baseline)return;
    const b=state.baseline,buildings=b.features.filter(f=>f.kind==='building');
    root.append(el('h2',state.phase==='results'?'Results Explorer':'Scenario Setup'),
      el('p',`Baseline ${b.baselineYear}: ${buildings.length} buildings, ${buildings.filter(f=>f.estimatedHeight).length} estimated heights.`),
      el('p',b.attribution),el('p','Future changes are possible scenarios, not guaranteed predictions.'));
    for(const warning of b.warnings)root.append(el('p',warning));
    if(state.phase==='scenario_setup'){
      const form=el('form');form.noValidate=true;
      const field=(label,name,value,readOnly=false)=>{const l=el('label',label+' '),input=el('input');input.type='number';input.name=name;input.value=value;input.step='any';input.readOnly=readOnly;l.append(input);form.append(l);return input;};
      const start=field('Start year','startYear',b.baselineYear,true),end=field('End year','endYear',formValues?.endYear??b.baselineYear+20),rate=field('Growth (%)','growthRate',formValues?.growthRate??5);
      const submit=el('button','Run Simulation');submit.type='submit';form.append(submit);
      form.onsubmit=e=>{e.preventDefault();formValues={startYear:start.valueAsNumber,endYear:end.valueAsNumber,growthRate:rate.valueAsNumber};act({type:'run',settings:formValues});render();};
      root.append(form,button('Change city',{type:'changeCity'}),legend(),viewport,renderError,el('p','Drag to rotate, scroll to zoom, right-drag to pan.'));
      draw();return;
    }
    if(state.phase==='results'&&state.scenario){
      const controls=el('div');controls.className='timeline';
      const yearLabel=el('label','Year '),slider=el('input');slider.type='range';slider.min=state.scenario.settings.startYear;slider.max=state.scenario.settings.endYear;slider.step=1;slider.value=state.selectedYear;yearLabel.append(slider);
      const compareLabel=el('label'),compare=el('input');compare.type='checkbox';compare.checked=state.comparison;compareLabel.append(compare,document.createTextNode('Compare with baseline'));
      const stats=el('p'),comparisonNote=el('p'),capacity=el('p');
      controls.append(yearLabel,compareLabel,button('Edit settings',{type:'editSettings'}),button('Change city',{type:'changeCity'}));
      root.append(controls,stats,comparisonNote,legend(),viewport,renderError,capacity,el('p','Drag to rotate, scroll to zoom, right-drag to pan.'));
      const refresh=()=>{
        const y=state.scenario.years.find(y=>y.year===state.selectedYear);
        if(!y)return;
        slider.value=y.year;compare.checked=state.comparison;
        message.textContent=state.error?.message??'';message.hidden=!state.error;
        stats.textContent=`${y.year} · ${y.buildingCount} total · +${y.simulatedBuildings.length} simulated · ${y.density.toFixed(2)} buildings/km²`;
        comparisonNote.textContent=state.comparison?`Left: baseline ${b.baselineYear} · Right: selected year ${y.year}`:'';
        comparisonNote.hidden=!state.comparison;
        capacity.textContent=y.capacityNotice??'';capacity.hidden=!y.capacityNotice;
        draw(y);
      };
      slider.oninput=()=>{act({type:'selectYear',year:Number(slider.value)});refresh();};
      compare.onchange=()=>{act({type:'compare',enabled:compare.checked});refresh();};
      refresh();
    }
  };
  render();return {root};
}
