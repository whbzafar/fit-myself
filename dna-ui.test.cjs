// Build first with node build.cjs. Requires jsdom 26.
const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom')
function load(prior){
  const dom=new JSDOM(fs.readFileSync('../Fit-Raho.html','utf8'),{url:'https://localhost/',runScripts:'outside-only'})
  const w=dom.window,doc=w.document,errors=[]
  w.structuredClone=structuredClone
  w.TextEncoder=TextEncoder
  if(prior)w.localStorage.setItem('fit-myself.v1',JSON.stringify(prior))
  w.addEventListener('error',e=>errors.push(e.message))
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  for(const s of doc.scripts)require('vm').runInContext(s.textContent,dom.getInternalVMContext())
  const el=s=>doc.querySelector(s)
  return {el,tap:s=>{el(s).click();assert.deepEqual(errors,[])},state:()=>JSON.parse(w.localStorage.getItem('fit-myself.v1')),close:()=>w.close()}
}
const {tap,el,state,close}=load()
tap('#wear')
assert.equal(state().worn.length,1)
assert.equal(el('#wear').getAttribute('aria-pressed'),'true')
tap('#wear')
assert.equal(state().worn.length,0)
tap('#wear')
tap('#save')
tap('#dna')
assert.equal(el('.dnaHero strong').textContent,'1')
assert.equal(el('.dnaTrait'),null)
tap('#done')
tap('#mix')
tap('#wear')
tap('#dna')
assert.equal(el('.dnaHero strong').textContent,'2')
assert.ok(el('.dnaTrait'))
tap('#useDNA')
assert.equal(state().dnaOff,true)
const prior=state()
close()
const next=load(prior)
next.tap('#dna')
assert.equal(next.el('#useDNA').checked,false)
assert.equal(next.state().worn.length,2)
next.tap('[data-unwear="0"]')
assert.equal(next.state().worn.length,1)
assert.deepEqual(next.state().saved,prior.saved)
next.tap('#useDNA')
next.tap('#personaliseDNA')
assert.ok(next.el('#wizard'))
next.close()
console.log('Wear, undo, distinct outfit counts, patterns, opt-out, reload, history removal and profile navigation passed')
