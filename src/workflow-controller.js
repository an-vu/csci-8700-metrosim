import { loadMap } from './map-loader.js';
import { validateSettings, runScenario } from './simulation-engine.js';
function reject(state, code, message) { const error={code,message}; return {ok:false,state:{...state,error},error}; }
function accept(state, changes) { return {ok:true,state:{...state,...changes,error:null},error:null}; }
export function dispatch(state, action, dependencies) {
  if (state.phase==='loading'||state.phase==='running') return reject(state,'busy','Wait for the current operation to finish.');
  if (action?.type==='selectCity') {
    if (state.phase!=='choose_city') return reject(state,'invalid_state','Choose a city from the city selection screen.');
    try {
      const baseline=(dependencies.loadMap??loadMap)(action.cityId,dependencies.readDataset);
      return accept(state,{phase:'scenario_setup',baseline,scenario:null,selectedYear:null,comparison:false});
    } catch (e) { return reject({...state,phase:'choose_city',baseline:null,scenario:null,selectedYear:null,comparison:false},e.code||'import_failed',e.message||'Map import failed.'); }
  }
  if(action?.type==='run'){
    if(state.phase!=='scenario_setup'||!state.baseline)return reject(state,'invalid_state','Load a baseline before running a scenario.');
    const recovery={...state,phase:'scenario_setup',scenario:null,selectedYear:null,comparison:false};
    try {const settings=validateSettings(state.baseline,action.settings);const scenario=(dependencies.runScenario??runScenario)(state.baseline,settings);return accept(state,{phase:'results',scenario,selectedYear:state.baseline.baselineYear,comparison:false});}
    catch(e){return reject(recovery,e.code||'simulation_failed',e.message||'Simulation failed.');}
  }
  if(action?.type==='selectYear'||action?.type==='compare'){
    if(state.phase!=='results'||!state.scenario)return reject(state,'invalid_state','Run a scenario first.');
    if(action.type==='selectYear'){
      if(!Number.isInteger(action.year)||!state.scenario.years.some(y=>y.year===action.year))return reject(state,'invalid_year','Choose an available simulation year.');
      return accept(state,{selectedYear:action.year});
    }
    if(typeof action.enabled!=='boolean')return reject(state,'invalid_action','Comparison must be on or off.');
    return accept(state,{comparison:action.enabled});
  }
  if(action?.type==='editSettings'){
    if(state.phase!=='results')return reject(state,'invalid_state','Open a completed scenario first.');
    return accept(state,{phase:'scenario_setup',scenario:null,selectedYear:null,comparison:false});
  }
  if(action?.type==='changeCity'){
    if(!['scenario_setup','results'].includes(state.phase))return reject(state,'invalid_state','No loaded city to change.');
    return accept(state,{phase:'choose_city',baseline:null,scenario:null,selectedYear:null,comparison:false});
  }
  return reject(state,'invalid_action','Unknown workflow action.');
}
