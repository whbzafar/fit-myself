// Feature vector: aspect ratio, six horizontal spans and split-leg signal.
// Synthetic flat-lays cover the cold start. Confirmed pieces are local examples.
const shapeLibrary=[
 ['Top',1.05,.74,1,.91,.68,.68,.69,0],
 ['Top',1.24,.61,.88,.97,1,1,.94,0],
 ['Top',.92,.91,1,.74,.64,.65,.65,0],
 ['Bottom',2.1,.78,.91,.98,1,.99,.98,1],
 ['Bottom',1.65,.63,.77,.82,.89,.94,.98,1],
 ['Bottom',1.95,.82,.96,1,.99,.98,.96,0],
 ['Bottom',.85,.76,.82,.87,.93,.97,.98,1],
 ['One-piece',1.73,.55,.55,.42,.6,.75,.94,0],
 ['One-piece',1.42,.58,.51,.52,.69,.83,.97,0],
 ['One-piece',2.25,.79,.76,.61,.71,.86,.97,0],
 ['Shoes',.44,.42,.64,.77,.93,1,.98,0],
 ['Shoes',.69,.49,.77,.85,.99,.97,.69,0],
 ['Shoes',.53,.95,1,1,1,.98,.95,0]
]
function recogniseShape(vector,examples,fallback){
  const neighbours=[]
  function add(kind,features,personal){
    if(!Array.isArray(features)||features.length!==vector.length)return
    const distance=Math.sqrt(vector.reduce((sum,v,i)=>sum+(v-features[i])**2,0))
    if(Number.isFinite(distance))neighbours.push({kind,distance,personal})
  }
  for(const [kind,...features] of shapeLibrary)add(kind,features,false)
  for(const example of examples)add(example.kind,example.vector,true)
  neighbours.sort((a,b)=>a.distance-b.distance)
  const close=neighbours.find(n=>n.personal && n.distance<.18)
  if(close)return {kind:close.kind,learned:true}
  const votes=new Map()
  for(const n of neighbours.slice(0,3)){
    if(n.distance>.8)continue
    const weight=(n.personal?1.8:1)/(.025+n.distance**2)
    votes.set(n.kind,(votes.get(n.kind)||0)+weight)
  }
  const [first,second]=[...votes].sort((a,b)=>b[1]-a[1])
  if(!first||second && first[1]<1.6*second[1])return {kind:fallback}
  return {kind:first[0]}
}

// Only remove background pixels connected to the edge. Interior prints stay intact.
function isolate(pixels,w,h){
  const count=w*h, rim=[],queue=new Int32Array(count),mask=new Uint8Array(count)
  for(let i=0;i<count;i++)if(i<w||i>=count-w||i%w===0||i%w===w-1)rim.push(i)
  const median=a=>a.sort((a,b)=>a-b)[a.length>>1]
  const bg=[0,1,2].map(c=>median(rim.map(i=>pixels[4*i+c])))
  const dist=i=>Math.hypot(pixels[4*i]-bg[0],pixels[4*i+1]-bg[1],pixels[4*i+2]-bg[2])
  const noise=median(rim.map(dist))
  const threshold=Math.max(27,3*noise)
  if(noise>22||rim.filter(i=>dist(i)>threshold).length>rim.length*.12)return false
  let end=0
  function visit(i){
    if(!mask[i] && dist(i)<=threshold){mask[i]=1;queue[end++]=i}
  }
  rim.forEach(visit)
  for(let j=0;j<end;j++){
    const i=queue[j]
    if(i>=w)visit(i-w)
    if(i<count-w)visit(i+w)
    if(i%w)visit(i-1)
    if(i%w<w-1)visit(i+1)
  }
  if(end<count*.12||end>count*.945)return false
  for(let i=0;i<count;i++)if(mask[i])pixels[4*i+3]=0
  return true
}

/* Flat-lay recognition. Estimate the backdrop from the outer rim, then
   compare the upper and lower spans of the contrasting silhouette. */
function scanPiece(pixels,w,h,colours,examples=[],details=false) {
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
  const vector=[ratio,...Array.from({length:6},(_,i)=>median(band(i/6,(i+1)/6).map(span))/width),Number(legs)].map(v=>+v.toFixed(3))
  const prediction=recogniseShape(vector,examples,kind)
  return details?{...prediction,color,vector}:{kind:prediction.kind,color}
}
async function readPiece(file,examples){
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
    const guess=scanPiece(c.getImageData(0,0,small.width,small.height).data,small.width,small.height,palette,examples,true)
    const frame=ctx.getImageData(0,0,canvas.width,canvas.height)
    let cutout
    if(guess.color && isolate(frame.data,canvas.width,canvas.height)){
      ctx.putImageData(frame,0,0)
      cutout=canvas.toDataURL('image/webp',.82)
    }
    return {photo,cutout,...guess}
  }finally{bitmap.close()}
}
function setupPhoto(item){
  const form=$('piece'), input=$('upload'), status=$('photoStatus')
  let draft=item.photo?.src || item.photo, vector=item.photo?.vector, options,  generated='', revision=0
  form.addEventListener('change',e=>{
    if(!['kind','color'].includes(e.target.name)||!generated)return
    const {title,color,kind}=form.elements
    if(title.value!==generated)return
    generated=color.value+' '+kind.value.toLowerCase()
    title.value=generated
  })
  const toggle=$('background')
  toggle.onclick=()=>{
    draft=draft===options.cutout?options.photo:options.cutout
    show()
  }
  function show(){
    toggle.hidden=!options?.cutout
    const transparent=draft && (draft===options?.cutout || !draft.startsWith('data:image/jpeg'))
    toggle.textContent=transparent?'Use original':'Remove background'
    $('imageBox').classList.toggle('cleared',!!transparent)
    $('imageBox').innerHTML=draft?'<img alt="Piece preview" src="'+esc(draft)+'">':icon('camera')
    $('discard').hidden=!draft
    $('pick').textContent=draft?'Change photo':'Add photo'
  }
  show()
  $('pick').onclick=()=>input.click()
  $('discard').onclick=()=>{
    revision++
    draft=vector=options=undefined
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
      const examples=items.filter(x=>x.id!==item.id && data.photos[x.id]?.vector)
        .map(x=>({kind:x.kind,vector:data.photos[x.id].vector}))
      const guess=await readPiece(file,examples)
      if(!form.isConnected||n!==revision)return
      options=guess
      vector=guess.vector
      draft=guess.cutout||guess.photo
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
      status.textContent=guess.color?(guess.learned?'Wardrobe match · ':'Estimate · ')+guess.color+(guess.kind?' · '+guess.kind:'')+'. Check category and colour below.':'Unclear outline. Set category and colour below.'
    }catch(e){
      status.textContent=e.name==='Error'?e.message:'Cannot read this image. Try a different JPEG or PNG.'
    }finally{if(n===revision)save.disabled=false}
  }
  return ()=>draft?{src:draft,vector}:undefined
}
if(typeof module!=='undefined')module.exports=Object.assign(scanPiece,{isolate,recogniseShape})
