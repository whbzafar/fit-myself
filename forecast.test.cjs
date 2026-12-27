const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {forecastSummary}=require('./forecast')
const url=process.env.FIT_TEST_URL||require('node:url').pathToFileURL(require('node:path').resolve('../Fit-Raho.html')).href
function fixture(d){
 const h={time:[],temperature_2m:[],apparent_temperature:[],relative_humidity_2m:[],precipitation_probability:[],wind_speed_10m:[]}
 for(let i=0;i<48;i++){
  const hour=i%24,t=new Date(d+'T00:00Z')
  t.setUTCHours(i)
  h.time.push(t.toISOString().slice(0,16))
  h.temperature_2m.push(hour<12?10:27)
  h.apparent_temperature.push(hour<12?8:hour<18?31:21)
  h.relative_humidity_2m.push(80)
  h.wind_speed_10m.push(28)
  h.precipitation_probability.push(hour===14?65:10)
 }
 return {hourly:h,timezone:'Asia/Karachi'}
}
const h=fixture('2026-12-31').hourly
assert.equal(forecastSummary(h,'2027-01-01',0).weather,'Cold')
assert.equal(forecastSummary(h,'2027-01-01',1).temp,'Hot')
assert.equal(forecastSummary(h,'2027-01-01',1).weather,'Rain')
assert.equal(forecastSummary(h,'2027-01-01',2).weather,'Mild')
h.wind_speed_10m[6]=null
assert.equal(forecastSummary(h,'2026-12-31',0),null)
async function test(){
 const browser=await chromium.launch({channel:'msedge',args:['--disable-gpu','--in-process-gpu']})
 try{
  const live=process.argv.includes('--live')
  const p=await browser.newPage({viewport:{width:414,height:900},serviceWorkers:'block'})
  p.setDefaultTimeout(25000)
  const errors=[],calls=[]
  p.on('pageerror',e=>errors.push(e.message))
  const tap=s=>p.click(s),state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('fit-myself.v1')))
  let date,fail=false
  await p.route('https://*.open-meteo.com/**',async r=>{
   const u=new URL(r.request().url())
   calls.push(u)
   if(live)return r.continue()
   if(fail)return r.abort()
   await r.fulfill({json:u.host.startsWith('geo')?{results:[{name:'Lahore',country:'Pakistan',latitude:31.558,longitude:74.35071}]}:fixture(date)})
  })
  await p.goto(url)
  date=await p.evaluate(()=>careDate())
  await tap('#pin')
  const before=await state()
  await tap('#forecast')
  assert.equal(calls.length,0)
  await p.fill('#skyCity','Lahore')
  await tap('#findCity button')
  await tap('#skyCities button:first-child')
  await p.waitForSelector('.skyPanel')
  assert.equal(calls[1].searchParams.get('latitude'),'31.6')
  assert.equal(calls[1].searchParams.get('longitude'),'74.4')
  if(live){
   console.log('Live city and hourly forecast loaded',await p.textContent('.skyPanel'))
   assert.deepEqual(errors,[])
   return
  }
  assert.equal(await p.locator('#skyApply').count(),0)
  await tap('[data-when="1"]')
  await tap('[data-period="1"]')
  assert.match(await p.textContent('#skyDetail'),/65%/)
  const look=()=>p.textContent('#skyOutfit .stylistLook')
  const a=await look()
  await tap('#skyAnother')
  const b=await look()
  assert.notEqual(a,b)
  await tap('#skyUnit')
  assert.equal(await look(),b)
  assert.match(await p.textContent('.skyPanel'),/81°F/)
  assert.deepEqual(before,await state())
  if(process.argv.includes('--preview'))await p.screenshot({path:'../Fit-Raho-weather.png'})
  await tap('#skyApply')
  const after=await state()
  assert.equal(after.days[1].weather,'Rain')
  assert.equal(after.index,1)
  assert.equal(await p.evaluate(()=>result.looks[1].map(x=>x.name).join('')),b)
  assert.deepEqual(before.days[0],after.days[0])
  assert.ok(!JSON.stringify(after).includes('Lahore'))
  await p.evaluate(()=>Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:(ok,no)=>no()}}))
  await tap('#forecast')
  await tap('#locate')
  assert.match(await p.textContent('#skyStatus'),/unavailable/)
  fail=true
  await p.fill('#skyCity','Lahore')
  await tap('#findCity button')
  await p.getByText('Weather unavailable. Try again or choose conditions manually.').waitFor()
  await tap('#close')
  fail=false
  await p.evaluate(()=>Object.defineProperty(navigator.geolocation,'getCurrentPosition',{value:ok=>ok({coords:{latitude:31.558,longitude:74.35071}})}))
  await p.setViewportSize({width:320,height:730})
  for(const lang of ['hi','ur','ar','en']){
    await tap('#settings summary')
    await p.selectOption('#language',lang)
    await tap('#forecast')
    await tap('#locate')
    await p.waitForSelector('.skyPanel')
    assert.equal(await p.locator('#modal').evaluate(el=>el.scrollWidth-el.clientWidth),0)
    await tap('#close')
  }
  assert.deepEqual(errors,[])
  console.log('Forecast windows, missing readings, privacy, locks, exact outfit, units, offline, denied location and four languages passed')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
