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

const {el,tap,state,close}=load()
const before=state()
tap('#journey')
tap('[name=path][value="1"]')
tap('#startJourney')
assert.equal(state().journey.goal,1)
assert.equal(el('[data-mission="1"]').disabled,true)
tap('#journeyCheck')
tap('#journeyCheck')
assert.equal(Object.keys(state().journey.done).length,0)
tap('#journeyCheck')
tap('#journalNow')
el('#reflection').value='<img src=x> morning reflection'
tap('#attachLook')
tap('#saveReflection')
assert.equal(el('.journalPair img'),null)
assert.equal(el('.journalPair p').textContent,'<img src=x> morning reflection')
const saved=state()
assert.deepEqual(saved.worn,before.worn)
assert.deepEqual(saved.days,before.days)
assert.deepEqual(saved.items,before.items)
close()
const next=load(saved)
next.tap('#journey')
assert.equal(next.el('#journeyCheck').getAttribute('aria-pressed'),'true')
next.tap('[data-journey=journal]')
assert.equal(next.el('#reflection').value,'<img src=x> morning reflection')
next.tap('#deleteReflection')
assert.equal(Object.keys(next.state().journey.journal).length,0)
next.tap('[data-journey=report]')
assert.equal(next.el('.journeyAwards span').textContent,'First step')
next.tap('#endJourney')
next.tap('#cancelJourney')
assert.ok(next.state().journey)
next.tap('#endJourney')
next.tap('#confirmJourney')
assert.equal(next.state().journey,undefined)
assert.deepEqual(next.state().items,before.items)
next.close()
const catchup=structuredClone(before)
catchup.journey={start:'2024-01-01',goal:0,done:{},journal:{'2024-01-01':{text:'Before',ids:[1,3,6]}}}
const later=load(catchup)
later.tap('#journey')
later.tap('[data-mission="12"]')
later.tap('#journeyCheck')
assert.deepEqual(later.state().journey.done,{'2024-01-13':true})
later.tap('#journalNow')
later.el('#reflection').value='After'
later.tap('#saveReflection')
assert.equal(later.el('.journalPair article:first-child p').textContent,'Before')
assert.equal(later.el('.journalPair article:last-child p').textContent,'After')
later.close()
console.log('Start, goal, future lock, check-in, undo, private journal, reload and isolated deletion passed')
