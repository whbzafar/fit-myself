const assert=require('node:assert/strict')
const model=require('./adaptive')
const {chromium}=require('playwright-core')
const url=process.env.FIT_TEST_URL||require('node:url').pathToFileURL(require('node:path').resolve('../Fit-Raho.html')).href
const rows=[6,7,8].map(id=>({event:'Work',parts:[{id:0},{id:3},{id}],vote:1}))
assert.equal(model([rows[0],rows[0]],'Work').pairs.length,0)
assert.equal(model(rows,'Dinner').pairs.length,0)
assert.ok(model(rows,'Work').score(rows[0].parts)>0)
rows[2].vote=-1
assert.equal(model(rows,'Work').pairs.length,0)
rows[0].vote=rows[1].vote=-1
assert.ok(model(rows,'Work').score(rows[0].parts)<0)
async function test(){
 const browser=await chromium.launch({channel:'msedge',args:['--disable-gpu','--in-process-gpu']})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url,{timeout:60000})
  p.setDefaultTimeout(6000)
  const tap=s=>p.click(s),look=()=>p.evaluate(()=>ids(result.looks[0]))
  const first=await look()
  const dislike='[data-feel="'+first.split('/')[0]+'"][data-value="-1"]'
  await tap('#styleMemory')
  await tap(dislike)
  if(process.argv.includes('--preview'))await p.screenshot({path:'../Fit-Raho-adaptive.png'})
  await tap('#cancelMemory')
  assert.equal(await look(),first)
  await tap('#styleMemory')
  await tap(dislike)
  await tap('#saveMemory')
  assert.notEqual(await look(),first)
  await p.reload({timeout:60000})
  assert.equal(await p.evaluate(()=>parseBackup(backupText(data)).comfort.length),1)
  await tap('#styleMemory')
  await tap('#memoryActive')
  await tap('#saveMemory')
  assert.equal(await look(),first)
  await tap('#pin')
  await tap('#styleMemory')
  await tap('#memoryActive')
  await tap('#saveMemory')
  assert.equal(await look(),first)
  await p.evaluate(()=>{
   data.ratings=[6,7].map(id=>{
    const parts=[0,3,id].map(n=>items[n])
    return {parts,event:'Work',key:ratingKey(parts,current()),vote:1}
   })
   render()
  })
  await tap('#dna')
  await tap('#dnaMemory')
  assert.equal(await p.locator('.memoryPair').count(),1)
  await tap('#memoryList summary')
  await tap('[data-dropvote="0"]')
  assert.equal(await p.locator('.memoryPair').count(),0)
  await tap('#saveMemory')
  assert.equal(await p.evaluate(()=>data.ratings.length),1)
  assert.deepEqual(errors,[])
  console.log('Pairing evidence, comfort, cancel, persistence, pause, lock and forgetting passed',url)
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
