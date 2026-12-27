// Build first with node build.cjs. Requires jsdom 26.
const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom')
function load(prior,theme){
  const dom=new JSDOM(fs.readFileSync('../Fit-Raho.html','utf8'),{url:'https://localhost/',runScripts:'outside-only'})
  const w=dom.window,doc=w.document,errors=[]
  const system={matches:true,addEventListener(_,fn){this.notify=fn}}
  w.matchMedia=()=>system
  if(theme)w.localStorage.setItem("raho.theme",theme)
  w.structuredClone=structuredClone
  w.TextEncoder=TextEncoder
  if(prior)w.localStorage.setItem('fit-myself.v1',JSON.stringify(prior))
  w.addEventListener('error',e=>errors.push(e.message))
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  for(const s of doc.scripts)require('vm').runInContext(s.textContent,dom.getInternalVMContext())
  const el=s=>doc.querySelector(s)
  return {w,doc,system,el,tap:s=>{el(s).click();assert.deepEqual(errors,[])},state:()=>JSON.parse(w.localStorage.getItem('fit-myself.v1')),close:()=>w.close()}
}

const {w,doc,system,el,tap,state,close}=load()
const original=state()
const change=(s,v)=>{el(s).value=v;el(s).dispatchEvent(new w.Event('change',{bubbles:true}))}
assert.equal(doc.documentElement.dataset.theme,'dark')
system.matches=false
system.notify()
assert.equal(doc.documentElement.dataset.theme,'light')
el('#settings').open=true
change('#theme','dark')
assert.equal(w.localStorage.getItem('raho.theme'),'dark')
change('#language','ar')
assert.equal(doc.dir,'rtl')
assert.match(el('#intro small').textContent,/[\u0600-\u06ff]/)
change('#language','en')
doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}))
assert.equal(el('#settings').open,false)
assert.equal(doc.activeElement,el('#settings summary'))
tap('#guide')
tap('#guideNext')
tap('#guideNext')
tap('#guideAction')
assert.equal(el('#guide'),null)
assert.equal(w.localStorage.getItem('raho.guide'),'done')
tap('#guideAgain')
tap('#guideSkip')
tap('#dockCloset')
assert.ok(el('#new'))
tap('#close')
assert.deepEqual(state(),original)
assert.equal(el('#dailyPick'),null)
close()
const prior=structuredClone(original)
for(const id of [101,102,103])prior.items.push({...prior.items[0],id,name:'My top '+id,color:id===103?'Rose':'Sky'})
prior.profile={avoid:['Rose'],love:[]}
prior.worn=[{parts:[{id:102}],date:'2026-10-01',key:'102'}]
const app=load(prior,'light')
assert.equal(app.doc.documentElement.dataset.theme,'light')
assert.equal(app.el('#dailyPick').dataset.piece,'102')
app.tap('#dailyPick')
assert.match(app.el('.pickPreview').textContent,/My top 102/)
app.tap('#done')
assert.deepEqual(app.state().days,prior.days)
app.tap('#dailyPick')
app.tap('#applyPick')
assert.match(app.state().days[0].lock,/^102\//)
assert.equal(app.el('#dailyPick'),null)
app.tap('#pin')
app.tap('#addDay')
assert.equal(app.el('#dailyPick'),null)
assert.equal(app.el('#intro h1').textContent,'Day 2')
app.close()
const scheduled=load({...original,start:'2032-02-29'})
assert.match(scheduled.el('#intro small').textContent,/February 29, 2032/)
assert.equal(scheduled.el('#intro h1').textContent,'Day 1')
scheduled.tap('#addDay')
assert.match(scheduled.el('#intro small').textContent,/March 1, 2032/)
scheduled.close()
console.log('Theme, live system change, RTL date, keyboard settings, guide, mobile wardrobe, daily pick preview, exclusions and locks passed')
