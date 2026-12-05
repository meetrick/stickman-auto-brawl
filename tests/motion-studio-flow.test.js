import test from 'node:test';
import assert from 'node:assert/strict';

test('studio controls switch every matchup, localized bookmarks and live/study mode without browser globals leaking',async()=>{
  const keys=['document','location','matchMedia','ResizeObserver','devicePixelRatio','requestAnimationFrame','localStorage'];
  const saved=Object.fromEntries(keys.map(k=>[k,globalThis[k]])),nodes=new Map();let nextFrame;
  const ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:k==='measureText'?s=>({width:s.length*6}):(...args)=>{for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v));},set:(o,k,v)=>(o[k]=v,true)});
  class Element{
    constructor(id=''){this.id=id;this.children=[];this.value='';this.textContent='';this.attributes={};this.checked=false;}
    append(child){this.children.push(child);if(child.id)nodes.set('#'+child.id,child);}
    replaceChildren(){for(const child of this.children)nodes.delete('#'+child.id);this.children=[];}
    setAttribute(k,v){this.attributes[k]=v;}
    get options(){return this.children;}
    getBoundingClientRect(){return {width:320,height:340};}
    getContext(){return ctx;}
  }
  for(const id of ['language','title','description','study','live','restart','pause','speed','effects','effects-label','boxer-label','kicker-label','mode-note','phase','clock','timeline','pair-label','study-pair','layout-label','bout-layout'])nodes.set('#'+id,new Element(id));
  for(const value of ['level','diagonal']){const option=new Element();option.value=value;nodes.get('#bout-layout').append(option);}
  nodes.set('canvas',new Element());nodes.set('.bookmarks',new Element());
  globalThis.document={createElement:()=>new Element(),querySelector:s=>nodes.get(s)||null,documentElement:{lang:'en'},hidden:false,addEventListener(){}};
  globalThis.location={search:'?pair=ninja&layout=diagonal&mode=live'};globalThis.localStorage={getItem:()=>null};globalThis.devicePixelRatio=2;
  globalThis.matchMedia=()=>({matches:true});globalThis.ResizeObserver=class{constructor(cb){this.cb=cb;}observe(){this.cb();}};
  globalThis.requestAnimationFrame=callback=>{nextFrame=callback;};
  try{
    await import('../motion-studio.js?studio-flow');
    const $=id=>nodes.get('#'+id);
    assert.equal($('study-pair').value,'ninja');assert.equal($('study-pair').options.length,6);
    assert.equal($('bout-layout').value,'diagonal');assert.equal($('bout-layout').disabled,false);assert.equal($('live').attributes['aria-pressed'],'true');
    assert.equal($('boxer-label').textContent,'NINJA');assert.ok(nodes.has('#mark-sweep'));
    $('language').onclick();assert.equal($('boxer-label').textContent,'닌자');assert.equal($('mark-sweep').textContent,'회전 쓸어차기');
    for(const [pair,label,mark]of[['judo','유도','throw'],['kickboxing','킥복싱','heel'],['classic','복싱','combo'],['boxing','복싱','boxingHook'],['taekwondo','태권도','hookKick']]){
      $('study-pair').value=pair;$('study-pair').onchange({target:$('study-pair')});
      assert.equal($('boxer-label').textContent,label);assert.ok(nodes.has('#mark-'+mark));
      $('live').onclick();assert.equal($('timeline').disabled,true);
      assert.ok($('mode-note').textContent.includes('실제 전투'));
      $('bout-layout').value='level';$('bout-layout').onchange({target:$('bout-layout')});assert.equal($('timeline').value,0);
      $('pause').onclick();for(let frame=0;frame<90;frame++)nextFrame(frame*16.667);
      $('mark-'+mark).onclick();assert.equal($('timeline').disabled,false);
      assert.equal($('bout-layout').disabled,true);
      assert.equal($('study').attributes['aria-pressed'],'true');assert.ok($('mode-note').textContent.includes('점수와 피해 판정은 없습니다'));
      $('restart').onclick();assert.equal($('timeline').value,0);
    }
  }finally{for(const k of keys)if(saved[k]===undefined)delete globalThis[k];else globalThis[k]=saved[k];}
});
