// Run after build.cjs with jsdom 26 available.
const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom')
async function test(){
  const dom=new JSDOM(fs.readFileSync('../Fit-Raho.html','utf8'),{url:'https://localhost/',runScripts:'outside-only'})
  const w=dom.window,d=w.document,el=s=>d.querySelector(s),errors=[]
  w.structuredClone=structuredClone
  w.TextEncoder=TextEncoder
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.addEventListener('error',e=>errors.push(e.message))
  w.localStorage.setItem('raho.language','ur')
  w.localStorage.setItem('raho.lite','true')
  for(const s of d.scripts)require('node:vm').runInContext(s.textContent,dom.getInternalVMContext())
  const settle=()=>new Promise(r=>setImmediate(r))
  const click=async s=>{el(s).click();await settle()}
  const change=async(s,v)=>{el(s).value=v;el(s).dispatchEvent(new w.Event('change',{bubbles:true}));await settle()}
  const state=()=>JSON.parse(w.localStorage.getItem('fit-myself.v1'))
  await settle()
  assert.equal(d.dir,'rtl')
  assert.match(el('#closet').textContent,/الماری/)
  assert.equal(el('#preview .pic:not(.custom)'),null)
  const before=state()
  await click('#lite')
  assert.ok(el('#preview .pic:not(.custom)'))
  for(const [lang,word] of [['ar','العمل'],['hi','दफ़्तर'],['en','Work'],['hi','दफ़्तर']]){
    await change('#language',lang)
    assert.equal(el('[data-event=Work]').textContent,word)
    assert.equal(d.dir,lang==='ar'?'rtl':'ltr')
    assert.equal(el('#save').getAttribute('aria-label').includes('Save'),lang==='en')
  }
  assert.deepEqual(state(),before)
  await click('#coach')
  el('#ask input').value='बारिश में डिनर, फ्लैट जूते'
  el('#ask').requestSubmit()
  await click('#applyLook')
  assert.equal(state().days[0].event,'Dinner')
  assert.equal(state().days[0].weather,'Rain')
  assert.equal(state().days[0].flat,true)
  await click('#closet');await click('#new')
  await change('[name=template]','4')
  assert.equal(el('#kind').value,'One-piece')
  assert.equal(el('[name=title]').value,'अबाया')
  el('[name=title]').value='Work'
  await click('#storePiece')
  assert.equal(state().items.at(-1).style,'Traditional')
  assert.equal(state().items.at(-1).level,2)
  assert.equal(el('#inside bdi').textContent,'Work')
  await click('#close')
  await click('#shopping')
  assert.match(el('#heading').textContent,/[\u0900-\u097f]/)
  await click('#shopNew')
  await change('[name=template]','0')
  assert.equal(el('#kind').value,'Top')
  assert.equal(el('[name=style]').value,'Traditional')
  el('[name=price]').value='20'
  el('[name=wears]').value='3'
  el('#shopForm').requestSubmit()
  await settle()
  assert.match(el('.shopIntro strong').textContent,/[\u0900-\u097f]/)
  await click('#close')
  await click('#journey')
  assert.match(el('#heading').textContent,/[\u0900-\u097f]/)
  await click('#startJourney')
  assert.match(el('.journeyTask h3').textContent,/[\u0900-\u097f]/)
  await click('#close')
  await change('#language','ar')
  await click('#journey')
  assert.match(el('.journeyTask h3').textContent,/[\u0600-\u06ff]/)
  await click('#close')
  await change('#language','hi')
  for(const id of ['care','groom','profile','trip','insights','saved']){
    await click('#'+id)
    assert.match(el('#heading').textContent,/[\u0900-\u097f]/)
    await click('#close')
  }
  assert.deepEqual(errors,[])
  w.close()
  console.log('Offline languages, language switching, Lite mode, coach, garment form and dialogs passed')
}
test().catch(e=>{console.error(e);process.exit(1)})
