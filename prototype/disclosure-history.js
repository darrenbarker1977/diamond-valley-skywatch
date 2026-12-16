// Native Back follows visible, explicitly expanded disclosures one level at a time.
export function createDisclosureHistory({root=document,prefix='detail:',active=()=>true,onChange=()=>{}}={}){
 const known=new Map(),tracked=new Set(),skip=new Set(['home-atlas-card','pointing','equipment','screen-awake-info','seen-history']);let serial=0;
 const idFor=node=>{if(!node.id)node.id=node.closest('#detail')&&node.dataset.detailKey?'dv-back-object-'+node.dataset.detailKey:'dv-back-detail-'+(++serial);return node.id;};
 const eligible=node=>node?.tagName==='DETAILS'&&!skip.has(node.id);
 const visible=node=>active()&&node?.isConnected&&!!node.getClientRects().length;
 function baseline(){for(const node of root.querySelectorAll('details'))if(eligible(node)){known.set(idFor(node),{node,open:node.open});if(!node.open)tracked.delete(node.id);}}
 root.addEventListener('toggle',event=>{const node=event.target;if(!eligible(node)||!node.isConnected)return;const id=idFor(node),prior=known.get(id);known.set(id,{node,open:node.open});if(prior?.node===node&&prior.open===node.open)return;if(node.open&&visible(node))tracked.add(id);else tracked.delete(id);onChange();},true);
 baseline();
 return {baseline,names(){return [...tracked].filter(id=>{const n=root.getElementById(id);return n?.open&&visible(n);}).map(id=>prefix+id);},isOpen(name){return this.names().includes(name);},close(name){const id=name.slice(prefix.length),node=root.getElementById(id);tracked.delete(id);if(eligible(node)){node.open=false;known.set(id,{node,open:false});}onChange();},restore(name){const id=name.slice(prefix.length),node=root.getElementById(id);if(!eligible(node)||!active())return false;node.open=true;known.set(id,{node,open:true});tracked.add(id);onChange();return true;}};
}
