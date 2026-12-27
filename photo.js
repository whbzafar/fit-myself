/* Flat-lay recognition. Estimate the backdrop from the outer rim, then
   compare the upper and lower spans of the contrasting silhouette. */
function scanPiece(pixels,w,h,colours) {
  const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  const rows=Array.from({length:h},()=>[])
  const border=[], all=[]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4, rgb=[pixels[i],pixels[i+1],pixels[i+2]]
    all.push(rgb)
    if(!x||!y||x===w-1||y===h-1)border.push(rgb)
  }
  const bg=[0,1,2].map(i=>median(border.map(p=>p[i])))
  const noise=median(border.map(p=>distance(p,bg)))
  const samples=[]
  all.forEach((p,i)=>{
    if(distance(p,bg)>Math.max(38,noise*3)){
      rows[Math.floor(i/w)].push(i%w)
      samples.push(p)
    }
  })
  // Ignore unrelated objects separated by clear horizontal space.
  let outline=[],group=[]
  for(const row of rows){
    if(row.length<Math.max(2,w*.04)){group=[];continue}
    group.push(row)
    if(group.length>outline.length)outline=group
  }
  if(noise>35||samples.length<all.length*.055||samples.length>all.length*.92||outline.length<5)return {}
  const span=r=>r[r.length-1]-r[0]+1
  const width=Math.max(...outline.map(span))
  const ratio=outline.length/width
  const band=(a,b)=>outline.slice(Math.floor(outline.length*a),Math.ceil(outline.length*b))
  const upper=median(band(.1,.36).map(span)),lower=median(band(.68,.93).map(span))
  const legs=band(.58,.94).filter(r=>r.some((x,i)=>i && x-r[i-1]>width*.045 && r[i-1]<w*.55 && x>w*.45)).length>outline.length*.18
  let kind
  if(ratio<.78)kind='Shoes'
  else if(legs && ratio>1.12)kind='Bottom'
  else if(ratio>1.3 && lower>upper*1.12)kind='One-piece'
  else if(ratio>1.52 && upper<lower*1.22)kind='Bottom'
  else if(ratio<1.35 || upper>lower*1.22)kind='Top'
  const rgb=[0,1,2].map(i=>median(samples.map(p=>p[i])))
  // Compare channel differences as well as brightness for dark fabrics.
  const chroma=([r,g,b])=>{
    const scale=110/Math.max(36,r,g,b)
    return [(r-g)*scale,(g-b)*scale,(b-r)*scale]
  }
  const score=hex=>{
    const ref=hex.slice(1).match(/../g).map(s=>parseInt(s,16))
    return distance(rgb,ref)+.6*distance(chroma(rgb),chroma(ref))
  }
  const color=Object.keys(colours).sort((a,b)=>score(colours[a])-score(colours[b]))[0]
  return {kind,color}
}
async function readPiece(file){
  if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>16*1024*1024)
    throw Error('Choose a JPEG, PNG or WebP up to 16 MB.')
  const bitmap=await createImageBitmap(file)
  try{
    const scale=Math.min(1,360/Math.max(bitmap.width,bitmap.height))
    const canvas=document.createElement('canvas')
    canvas.width=Math.round(bitmap.width*scale)
    canvas.height=Math.round(bitmap.height*scale)
    const ctx=canvas.getContext('2d')
    if(Math.min(canvas.width,canvas.height)<30)throw Error('Choose a larger photo.')
    ctx.fillStyle='white'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
    const photo=canvas.toDataURL('image/jpeg',.77)
    const small=document.createElement('canvas')
    small.width=Math.round(canvas.width/3)
    small.height=Math.round(canvas.height/3)
    const c=small.getContext('2d')
    c.drawImage(canvas,0,0,small.width,small.height)
    return {photo,...scanPiece(c.getImageData(0,0,small.width,small.height).data,small.width,small.height,palette)}
  }finally{bitmap.close()}
}
function setupPhoto(item){
  const form=$('piece'), input=$('upload'), status=$('photoStatus')
  let draft=item.photo, generated='', revision=0
  function show(){
    $('imageBox').innerHTML=draft?'<img alt="Piece preview" src="'+esc(draft)+'">':icon('camera')
    $('discard').hidden=!draft
    $('pick').textContent=draft?'Change photo':'Add photo'
  }
  show()
  $('pick').onclick=()=>input.click()
  $('discard').onclick=()=>{
    revision++
    draft=undefined
    show()
    status.textContent='Photo removed. Save to apply.'
    $('storePiece').disabled=false
  }
  input.onchange=async()=>{
    const file=input.files[0]
    if(!file)return
    input.value=''
    const n=++revision
    const save=$('storePiece')
    save.disabled=true
    status.textContent='Checking shape and colour…'
    try{
      const guess=await readPiece(file)
      if(!form.isConnected||n!==revision)return
      draft=guess.photo
      show()
      if(guess.kind && $('kind').value!==guess.kind){
        $('kind').value=guess.kind
        $('kind').onchange()
      }
      if(guess.color)form.elements.color.value=guess.color
      const title=form.elements.title
      if(guess.kind && (!title.value||title.value===generated)){
        generated=guess.color+' '+guess.kind.toLowerCase()
        title.value=generated
      }
      status.textContent=guess.color?'Estimate · '+guess.color+(guess.kind?' · '+guess.kind:'')+'. Check category and colour below.':'Unclear outline. Set category and colour below.'
    }catch(e){
      status.textContent=e.name==='Error'?e.message:'Cannot read this image. Try a different JPEG or PNG.'
    }finally{if(n===revision)save.disabled=false}
  }
  return ()=>draft
}
if(typeof module!=='undefined')module.exports=scanPiece
