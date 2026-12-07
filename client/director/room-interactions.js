// Older district adapters return only success. Publish the receipt if the
// physical interaction did not already emit its own world event.
export function observeRoomInteractions({rooms,world,submit,signal}) {
  const interact=rooms.interact;
  let receipt;
  const off=world.onEvent(event=>{
    if(receipt && (event.type===receipt.action || event.type==='bank_robbery' && receipt.action==='rob_bank'))receipt.emitted=true;
  });
  rooms.interact=function(position,override) {
    const nearest=rooms.nearestInteractable?.(position,1.85);
    let action=override ?? nearest?.action;
    if(!action){
      const room=rooms.zoneAt(position);
      room?.group.traverse(node=>{
        if(action)return;
        const matched=node.userData.ciwLandmark?.approachPoints?.some(p=>Math.hypot(p.x-position.x,p.y-position.y,p.z-position.z)<1.4);
        if(matched)action=node.userData.ciwActions?.find(spec=>spec.action!==(rooms.alarmActive?'trigger_bank_alarm':'reset_bank_alarm'))?.action;
      });
    }
    const frame={action,emitted:false};
    receipt=frame;
    try{
      const ok=interact.call(rooms,position,override);
      if(ok && action && !frame.emitted)submit({type:action,position,sourceChannel:'action'});
      return ok;
    }finally{receipt=null;}
  };
  signal.addEventListener('abort',()=>{rooms.interact=interact;off();},{once:true});
}
