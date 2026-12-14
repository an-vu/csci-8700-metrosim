function reject(state, code, message) { const error={code,message}; return {ok:false,state:{...state,error},error}; }
function accept(state, changes) { return {ok:true,state:{...state,...changes,error:null},error:null}; }
export function dispatch(state, action, dependencies) {
  if (action?.type==='selectCity') {
    if (state.phase!=='choose_city') return reject(state,'invalid_state','Choose a city from the city selection screen.');
    try {
      const baseline=dependencies.loadMap(action.cityId,dependencies.readDataset);
      return accept(state,{phase:'scenario_setup',baseline,scenario:null,selectedYear:null,comparison:false});
    } catch (e) { return reject({...state,phase:'choose_city',baseline:null,scenario:null,selectedYear:null,comparison:false},e.code||'import_failed',e.message||'Map import failed.'); }
  }
  throw Object.assign(new Error('Workflow action not implemented'),{code:'not_implemented'});
}
