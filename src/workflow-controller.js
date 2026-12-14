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
  throw Object.assign(new Error('Workflow action not implemented'),{code:'not_implemented'});
}
