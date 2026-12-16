// Native Back follows visible, explicitly expanded disclosures one level at a time.
export function createDisclosureHistory({root=document,prefix='detail:',active=()=>true,onChange=()=>{}}={}){
 let pending=false;const notify=()=>{if(pending)return;pending=true;queueMicrotask(()=>{pending=false;onChange();});};
 const known=new Map(),tracked=new Set(),remembered=new Set(),skip=new Set(['home-atlas-card','pointing','equipment','screen-awake-info','seen-history']);let serial=0;
 const idFor=node=>{if(!node.id)node.id=node.closest('#detail')&&node.dataset.detailKey?'dv-back-object-'+node.dataset.detailKey:'dv-back-detail-'+(++serial);return node.id;};
 const eligible=node=>node?.tagName==='DETAILS'&&!skip.has(node.id);
 const visible=node=>active()&&node?.isConnected&&!!node.getClientRects().length;
 function baseline(){tracked.clear();for(const node of root.querySelectorAll('details'))if(eligible(node)){known.set(idFor(node),{node,open:node.open});if(!node.open){tracked.delete(node.id);remembered.delete(node.id);}}}
 function changed(node){if(!eligible(node)||!node.isConnected)return;const id=idFor(node),prior=known.get(id);known.set(id,{node,open:node.open});if(!prior){return;}if(prior.open===node.open)return;if(node.open&&visible(node)){tracked.add(id);remembered.add(id);}else{tracked.delete(id);remembered.delete(id);}notify();}
 root.addEventListener('toggle',event=>changed(event.target),true);
 const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='attributes')changed(r.target);else for(const n of r.addedNodes)if(n.nodeType===1){if(n.tagName==='DETAILS')changed(n);for(const d of n.querySelectorAll('details'))changed(d);}}});observer.observe(root.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
 baseline();
 return {baseline,names(){for(const id of remembered){const n=root.getElementById(id);if(n?.open&&visible(n))tracked.add(id);}return [...tracked].filter(id=>{const n=root.getElementById(id);return n?.open&&visible(n);}).map(id=>prefix+id);},isOpen(name){return this.names().includes(name);},close(name){const id=name.slice(prefix.length),node=root.getElementById(id);tracked.delete(id);remembered.delete(id);if(eligible(node)){node.open=false;known.set(id,{node,open:false});}notify();},restore(name){const id=name.slice(prefix.length);let node=root.getElementById(id);if(!eligible(node)||!active())return false;if(node.classList.contains('day-temperatures')){const button=node.closest('.day-card')?.querySelector('.day');if(button?.getAttribute('aria-pressed')==='false'){button.click();node=root.getElementById(id);if(!node)return false;}}node.open=true;known.set(id,{node,open:true});tracked.add(id);remembered.add(id);notify();return true;}};
}
