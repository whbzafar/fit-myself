// Run after build.cjs with jsdom 26 and @napi-rs/canvas 0.1.80.
const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom')
const {createCanvas,Path2D,loadImage}=require('@napi-rs/canvas')
const {studioAdd,studioLayout,studioMove,studioRestore}=require('./studio')
const top={id:1,kind:'Top'},bottom={id:3,kind:'Bottom'},shoe={id:6,kind:'Shoes'},dress={id:20,kind:'One-piece'}
const layers=studioLayout([top,bottom,shoe])
const one=studioAdd(layers,dress)
assert.deepEqual(one.map(t=>t.id),[20,6])
assert.deepEqual(studioAdd(one,top).map(t=>t.id),[1,6])
assert.deepEqual(studioRestore(one,[shoe]).map(t=>t.id),[6])
studioMove(one[0],-1e4,1e4)
assert.ok(one[0].box[0]>0&&one[0].box[1]<1150)
async function test(){
  const dom=new JSDOM(fs.readFileSync('../Fit-Raho.html','utf8'),{url:'https://localhost/',runScripts:'outside-only'})
  const w=dom.window,doc=w.document,errors=[],draws=[]
  w.structuredClone=structuredClone
  w.Path2D=Path2D
  w.addEventListener('error',e=>errors.push(e.message))
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.HTMLCanvasElement.prototype.getContext=function(){
    this.real||=createCanvas(this.width,this.height)
    return this.real.getContext('2d')
  }
  w.HTMLCanvasElement.prototype.toBlob=function(cb){cb(this.real.toBuffer('image/png'))}
  w.Image=class {
    async decode(){
      assert.match(this.src,/^data:image/)
      this.decoded=await loadImage(this.src)
      draws.push(this.src.length)
    }
    get naturalWidth(){return this.decoded.width}
    get naturalHeight(){return this.decoded.height}
  }
  const proto=Object.getPrototypeOf(createCanvas(1,1).getContext('2d'))
  const original=proto.drawImage
  proto.drawImage=function(img,...args){return original.call(this,img.decoded||img,...args)}
  let output
  w.URL.createObjectURL=blob=>{output=blob;return 'blob:local'}
  w.HTMLAnchorElement.prototype.click=()=>{}
  for(const s of doc.scripts)require('vm').runInContext(s.textContent,dom.getInternalVMContext())
  const el=s=>doc.querySelector(s),tap=s=>el(s).click(),state=()=>JSON.parse(w.localStorage.getItem('fit-myself.v1'))
  const settle=async()=>{
    for(let i=0;i<100&&el('#art0').dataset.ready!=='true';i++)await new Promise(r=>setTimeout(r,15))
    assert.equal(el('#art0').dataset.ready,'true')
  }
  const before=state()
  tap('#studio')
  await settle()
  assert.equal(draws.length,1)
  tap('#exportBoard')
  await new Promise(r=>setImmediate(r))
  assert.equal(output.readUInt32BE(16),1080)
  assert.equal(output.readUInt32BE(20),1350)
  if(process.argv.includes('--preview'))fs.writeFileSync('../Fit-Raho-card.png',output)
  const a=el('#caption0').textContent
  tap('#copyBoard')
  const transfer=new Map()
  const dataTransfer={setData:(key,v)=>transfer.set(key,v),getData:key=>transfer.get(key)}
  el('[data-garment="2"]').ondragstart({dataTransfer})
  el('#art1').ondrop({dataTransfer,preventDefault(){}})

  assert.ok(el('#caption1').textContent.includes('Wine tee'))
  assert.equal(el('#caption0').textContent,a)
  tap('[data-paper="1"]')
  tap('[data-layer="2"]')
  el('#art1').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight'}))
  tap('#pinBoard')
  const pin=state().studioPins[0]
  assert.equal(pin.paper,1)
  assert.equal(pin.layers[0].box[0],330)
  assert.equal(pin.layers[0].name,undefined)
  assert.deepEqual(state().days,before.days)
  assert.deepEqual(state().items,before.items)
  tap('#dropLayer')
  tap('[data-load="0"]')
  assert.ok(el('#caption1').textContent.includes('Wine tee'))
  tap('[data-unpin="0"]')
  assert.equal(state().studioPins.length,0)
  tap('#close')
  tap('#closet')
  tap('#new')
  el('#piece').elements.title.value='Private garment name'
  tap('#storePiece')
  tap('#close')
  const custom=state().items.at(-1)
  tap('#studio')
  tap('[data-garment="'+custom.id+'"]')
  await settle()
  tap('#pinBoard')
  assert.ok(!JSON.stringify(state().studioPins).includes(custom.name))
  tap('#close')
  tap('#closet')
  tap('[data-edit="'+custom.id+'"]')
  tap('#delete')
  assert.ok(!state().studioPins[0].layers.some(t=>t.id===custom.id))
  tap('#close')
  tap('#lite')
  tap('#studio')
  await settle()
  assert.equal(draws.length,2)
  assert.deepEqual(errors,[])
  w.close()
  console.log('Studio cards, sprite, export dimensions, Lite mode, layer controls, keyboard, pins and isolation passed')
}
test().catch(e=>{console.error(e);process.exit(1)})
