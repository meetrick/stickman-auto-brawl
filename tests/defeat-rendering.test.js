import test from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../app.js?v=20261202-contextual-ko';
import {Renderer} from '../renderer.js?v=20261202-contextual-ko';

test('settled bodies draw behind living fighters while airborne KO bodies retain depth order',()=>{
  const saved={matchMedia:globalThis.matchMedia,ResizeObserver:globalThis.ResizeObserver};
  globalThis.matchMedia=()=>({matches:false});globalThis.ResizeObserver=class{observe(){}};
  const alphas=[],ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:10}):()=>{},set:(o,k,v)=>{if(k==='globalAlpha')alphas.push(v);o[k]=v;return true;}});
  try{
    const r=new Renderer({getContext:()=>ctx,getBoundingClientRect:()=>({width:390,height:500})});
    const w=new Match(12,4),[rest,air,a,b]=w.fighters;
    rest.receiveHit(999,100,0,0);rest.settleDeath(w);rest.y=570;
    air.receiveHit(999,300,0,200);air.z=30;air.y=530;a.y=300;b.y=400;
    const before=structuredClone(w.fighters),order=[];const draw=r.fighter;
    r.fighter=f=>order.push(f.id);r.draw(w);assert.deepEqual(order,[rest.id,a.id,b.id,air.id]);
    r.fighter=draw;ctx.globalAlpha=1;r.fighter(rest,w.time);assert.ok(alphas.includes(.64));
    assert.deepEqual(structuredClone(w.fighters),before);
  }finally{Object.assign(globalThis,saved);}
});
