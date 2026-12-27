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

const seed=load()
const prior=seed.state()
seed.close()
prior.items.push({id:12,kind:'Shoes',color:'Black',name:'Boots',level:3,flat:true,available:true})
const {tap,el,state,close}=load(prior)
tap('#shopping')
tap('[data-gap="One-piece"]')
const form=el('#shopForm'),f=form.elements
assert.equal(f.kind.value,'One-piece')
f.title.value='<test>'
f.price.value='29.95'
f.limit.value='30'
f.wears.value='0'
assert.equal(form.checkValidity(),false)
f.wears.value='5'
form.requestSubmit()
assert.equal(el('.shopIntro strong').textContent,'Fills a gap')
assert.ok(el('.shopStats').textContent.includes('5.99'))
assert.equal(el('.shopLook test'),null)
assert.ok(el('.shopLook').textContent.includes('Boots'))
tap('#shopSave')
assert.equal(state().shopping.list.length,1)
assert.deepEqual(state().items,prior.items)
assert.deepEqual(state().days,prior.days)
el('#shopLimit').elements.budget.value='0'
el('#shopLimit').requestSubmit()
assert.ok(el('.shopRow').textContent.includes('Over budget'))
const after=state()
close()
const next=load(after)
next.tap('#shopping')
next.tap('[data-shop="0"]')
next.tap('#shopEdit')
assert.equal(next.el('[name=title]').value,'<test>')
next.el('[name=price]').value='0'
next.el('#shopForm').requestSubmit()
next.tap('#shopSave')
assert.equal(next.state().shopping.list.length,1)
assert.equal(next.state().shopping.list[0].price,0)
next.tap('[data-shop="0"]')
next.tap('#shopRemove')
assert.equal(next.state().shopping.list.length,0)
next.close()
console.log('Shopping form, cost estimate, preview, budget changes, shortlist reload, edit and removal passed')
