const {chromium}=require('playwright-core')
const assert=require('node:assert/strict'),match=require('./digitize.js')
const x={id:9,kind:'Top',color:'Wine'},vector=[1,.5,.9,.8,.6,.6,.6,0]
const photos={9:{src:'old',vector}}
assert.equal(match({photo:'new',vector:[1.03,...vector.slice(1)]},'Top','Wine',[x],photos).x,x)
assert.equal(match({photo:'new',vector},'Top','Ink',[x],photos),undefined)
assert.equal(match({photo:'old'},'Bottom','Ink',[x],photos).exact,true)
async function run(){
 const browser=await chromium.launch({channel:'msedge',args:['--disable-gpu','--in-process-gpu']})
 try{
  const p=await browser.newPage({viewport:{width:430,height:974}})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('../Fit-Raho.html')).href)
  const click=s=>p.click('#'+s),open=async()=>{await click('dockCloset');await click('scanCloset')}
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('fit-myself.v1')))
  const photo=async(blank=false)=>({name:'piece.png',mimeType:'image/png',buffer:Buffer.from(await p.evaluate(blank=>{
    const c=document.createElement('canvas')
    c.width=c.height=360
    const a=c.getContext('2d')
    a.fillStyle='white';a.fillRect(0,0,360,360)
    if(!blank){
      a.fillStyle='#792438'
      a.fill(new Path2D('M142 48 Q180 91 218 48 L268 68 L310 133 L259 161 L252 145 L252 310 L108 310 L108 145 L101 161 L50 133 L92 68Z'))
      a.strokeStyle='#591828';a.lineWidth=4;a.stroke(new Path2D('M136 51 Q180 106 224 51 M110 299 H250 M56 125 L105 152 M304 125 L255 152'))
    }
    return c.toDataURL().split(',')[1]
  },blank),'base64')})
  const shirt=await photo(),blank=await photo(true)
  await open()
  await p.setInputFiles('#scanFiles',Array(13).fill(shirt))
  assert.ok(await p.textContent('#scanError'))
  await p.setInputFiles('#scanFiles',[shirt,shirt,{...shirt,buffer:Buffer.from('invalid')},blank])
  await p.waitForSelector('#scanImage')
  assert.equal(await p.inputValue('#kind'),'Top')
  assert.equal(await p.inputValue('[name=color]'),'Wine')
  if(process.argv.includes('--preview'))await p.screenshot({path:'../Fit-Raho-scan.png'})
  await click('scanToggle')
  await p.fill('[name=title]','My tee')
  await p.evaluate(()=>{window.original=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')}})
  await click('scanSave')
  assert.ok(await p.textContent('#scanSaveError'))
  assert.equal((await state()).items.length,9)
  await p.evaluate(()=>Storage.prototype.setItem=window.original)
  await click('scanSave')
  await p.waitForSelector('.scanWarning')
  assert.match(await p.textContent('.scanWarning'),/Photo already saved.*My tee/)
  await click('scanSkip')
  await p.waitForSelector('#scanReview [role=alert]')
  await click('scanSkip')
  await p.waitForSelector('#scanImage')
  assert.equal(await p.inputValue('#kind'),'')
  await p.selectOption('#kind','Bottom')
  await p.selectOption('[name=color]','Ink')
  await click('scanSave')
  await p.waitForSelector('#scanCloset')
  const saved=await state()
  assert.equal(saved.items.length,11)
  assert.equal(saved.items.at(-1).kind,'Bottom')
  assert.match(saved.photos[saved.items[9].id].src,/^data:image\/jpeg/)
  await p.evaluate(()=>parseBackup(backupText(data)))
  await p.reload()
  await p.setViewportSize({width:320,height:760})
  for(const lang of ['ur','ar','hi','en']){
    await p.click('#settings summary')
    await p.selectOption('#language',lang)
    await open()
    await p.setInputFiles('#scanCapture',shirt)
    await p.waitForSelector('.scanWarning')
    assert.equal(await p.locator('#modal').evaluate(el=>el.scrollWidth-el.clientWidth),0)
    await click('close')
  }
  assert.equal((await state()).items.length,11)
  assert.deepEqual(errors,[])
  console.log('Batch, duplicate hints, cutout, quota retry, unclear and corrupt images, backup, cancel and four languages passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
