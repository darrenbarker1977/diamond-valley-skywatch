import {createAppHistory} from './app-history.js?v=back-1';
import {createDisclosureHistory} from './disclosure-history.js?v=back-2';
export function createStandaloneBack(dialog){
 const base={view:'forecast',underlay:'forecast',section:'objects',stage:null,layers:[]};let applying=false,order=[];
 const disclosures=createDisclosureHistory({prefix:'forecast-detail:',onChange:()=>sync()});
 const open=name=>name==='weather'?dialog.open:disclosures.isOpen(name);
 const layers=()=>{order=order.filter(open);for(const name of [...disclosures.names(),...(dialog.open?['weather']:[])])if(!order.includes(name))order.push(name);return [...order];};
 const history=createAppHistory({initialRoute:base,onRestore:target=>{applying=true;try{for(const name of [...layers()].reverse())if(!target.layers.includes(name)){if(name==='weather')dialog.reader.close();else disclosures.close(name);}for(const name of target.layers)if(!open(name)){if(name==='weather'&&dialog.reader.date)dialog.showModal();else if(name!=='weather')disclosures.restore(name);}history.commit({...base,layers:layers()},{replace:true});}finally{applying=false;}}});
 function sync(){if(applying)return;const actual=layers(),prior=history.current.layers;if(JSON.stringify(actual)===JSON.stringify(prior))return;const removed=prior.some(x=>!actual.includes(x)),added=actual.some(x=>!prior.includes(x));if(removed&&!added&&prior.length-actual.length===1&&actual.every((x,i)=>x===prior[i])&&history.back())return;history.commit({...base,layers:actual},{replace:removed});}
 new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
 history.restore();
}
