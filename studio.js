// Coordinates are in export pixels, independent of screen size or direction.
const studioPapers=[['Ivory','#fcf6eb','#652639'],['Rose','#f8e7e2','#702537'],['Sky','#e5eff3','#253f54']]
const studioOrder=['Top','Bottom','One-piece','Shoes']
function studioLayout(look){
  const single=look.some(x=>x.kind==='One-piece')
  const grid={Top:[310,518,550,-8],Bottom:[774,651,730,8],
    'One-piece':[423,615,750,-6],Shoes:single?[786,892,430,9]:[350,931,400,-7]}
  return look.map(x=>({id:x.id,kind:x.kind,box:grid[x.kind]}))
}
function studioAdd(layers,x){
  const keep=layers.filter(t=>t.kind!==x.kind&&(x.kind==='Shoes'||t.kind==='Shoes'||
    (x.kind!=='One-piece'&&t.kind!=='One-piece')))
  const next=[...keep,x].sort((a,b)=>studioOrder.indexOf(a.kind)-studioOrder.indexOf(b.kind))
  const changed=layers.some(t=>t.kind==='One-piece')!==next.some(t=>t.kind==='One-piece')
  return studioLayout(next).map(t=>changed?t:{...t,box:layers.find(y=>y.kind===t.kind)?.box||t.box})
}
function studioMove(layer,x,y){
  const [,,size,angle]=layer.box
  const r=size/2,rx=layer.kind==='Bottom'?260:r
  layer.box=[Math.round(Math.min(1064-rx,Math.max(16+rx,x))),Math.round(Math.min(1150-r,Math.max(205+r,y))),size,angle]
}
function studioRestore(layers,closet){
  return layers.filter(t=>closet.some(x=>x.id===t.id&&x.kind===t.kind)).map(t=>({...t,box:[...t.box]}))
}
if(typeof module!=='undefined')module.exports={studioLayout,studioAdd,studioMove,studioRestore}

function openStudio(fitting=false){
  let tone=1,frame=1
  const first=result.looks[data.index]||[]
  const available=items.filter(x=>x.available)
  const second=first.length?planWithDNA(items,days,0,data.index,ids(first),data.profile,data.ratings).looks[data.index]:[]
  const boards=[first,second||first].map((look,i)=>({layers:studioLayout(look),paper:i?2:0}))
  const pins=data.studioPins||=[]
  let active=0,selected=boards[0].layers[0]?.id,filter='',gesture=null
  const images=new Map(),versions=new WeakMap()
  const item=t=>items.find(x=>x.id===t.id)
  const board=()=>boards[active]
  const selectedLayer=()=>board().layers.find(t=>t.id===selected)
  const say=text=>{$('studioStatus').textContent=text}
  const tr=displayPrefs.translate
  modal(fitting?'Virtual fitting room':'Visual Style Studio',`<section id="studioRoom">
    <div class="tripTabs" id="studioModes"><button id="flatView">Flat lay</button><button id="fitView">Virtual fitting room</button></div>
    <p class="studioHint" id="flatHint">Choose A or B. Tap or drag clothes onto a card. Move pieces with a pointer or arrow keys.</p>
    <div id="fitControls" hidden>
      <p class="studioHint">Compare colours and shapes. Illustrations cannot predict size or fit. Grey fills missing pieces.</p>
      <div class="fitOptions"><label>Frame<select id="fitFrame"><option>Narrow</option><option selected>Regular</option><option>Broad</option></select></label>
      <div><span>Mannequin tone</span><div id="fitTones">${fitTones.map((c,i)=>'<button style="--tone:'+c+'" aria-label="Mannequin tone '+(i+1)+'"></button>').join('')}</div></div>
      <label><input type="checkbox" id="fitTuck">Tuck top</label></div></div>
    <div class="studioGrid"><div>
      <div class="studioPair">${boards.map((b,i)=>`<section class="studioPanel">
        <button data-board="${i}">${i?'B':'A'} <span></span></button>
        <canvas id="art${i}" width="1080" height="1350" tabindex="0" aria-describedby="caption${i}"></canvas>
        <div id="caption${i}" class="sub"></div></section>`).join('')}</div>
      <label id="fitQuick" hidden>Swap or add a piece<select id="fitSwap"><option value="">Choose</option></select></label>
      <div id="studioPalette" aria-live="polite"></div>
      <div id="studioLayers"></div>
      <div class="studioTools"><button id="dropLayer">Remove</button><button id="tidy">Reset layout</button><button id="copyBoard"></button></div>
      <div class="studioTools" id="papers">${studioPapers.map(([name,bg],i)=>'<button data-paper="'+i+'"><i class="dot" style="background:'+bg+'"></i>'+name+'</button>').join('')}</div>
      <div class="studioExport"><button id="pinBoard" class="outline">Pin to mood board</button>
      <button id="exportBoard" class="primary">Download PNG</button><button class="outline" id="shareBoard" hidden>Share card</button></div>
      <span id="flatPrivacy" class="sub">Cards include visible photos and colours. Names and profile details stay private.</span>
      <div id="studioStatus" role="status"></div>
    </div><aside><h3>Wardrobe</h3>
      <label>Category<select id="studioFilter"><option value="">All pieces</option>${studioOrder.map(k=>'<option value="'+k+'">'+k+'</option>').join('')}</select></label>
      <div id="studioShelf"></div><h3>Mood board</h3>
      <div id="studioPins"></div></aside></div></section>`)
  const room=$('studioRoom')
  const canvas=i=>$('art'+i)
  // Use the same bundled sprite as the planner, including in the offline HTML.
  function artwork(x){
    if(displayPrefs.lite)return null
    if(!images.has(x.id)){
      let url=data.photos[x.id]?.src||data.photos[x.id]
      if(x.id<9){
        if(images.has('sheet'))return images.get('sheet')
        const probe=document.createElement('span')
        probe.className='pic'
        probe.hidden=true
        room.append(probe)
        url=getComputedStyle(probe).backgroundImage.slice(5,-2)
        probe.remove()
      }
      if(!url)return null
      const image=new Image()
      image.src=url
      const ready=image.decode().then(()=>image,()=>null)
      images.set(x.id,ready)
      if(x.id<9)images.set('sheet',ready)
    }
    return images.get(x.id)
  }
  function drawPiece(ctx,x,box,image){
    const [cx,cy,size,angle]=box
    ctx.save()
    ctx.translate(cx,cy)
    ctx.rotate(angle*Math.PI/180)
    if(image){
      const sample=x.id<9
      // The source sheet has taller trousers and a shorter footwear row.
      const [start,end]=sample?[[0,418],[418,950],[950,1254]][Math.floor(x.id/3)]:[0,1254]
      const w=image.naturalWidth/(sample?3:1),h=image.naturalHeight*(end-start)/1254
      const scale=(sample||x.kind!=='Bottom'?size:540)/Math.max(w,h)
      if(sample)ctx.globalCompositeOperation='multiply'
      else {
        ctx.shadowColor='#28110f22'
        ctx.shadowBlur=24
        ctx.shadowOffsetY=14
      }
      ctx.drawImage(image,sample?x.id%3*w:0,image.naturalHeight*start/1254,w,h,-w*scale/2,-h*scale/2,w*scale,h*scale)
    }else{
      const s=(x.kind==='Bottom'?540:size)/28
      ctx.scale(s,s)
      ctx.translate(-12,-12)
      ctx.fillStyle=palette[x.color]
      ctx.strokeStyle='#35142133'
      ctx.lineWidth=.15
      const shape=new Path2D(garmentShapes[x.kind])
      ctx.fill(shape)
      ctx.stroke(shape)
    }
    ctx.restore()
  }
  async function paint(el,b){
    const version=(versions.get(el)||0)+1
    versions.set(el,version)
    el.dataset.ready='false'
    const layers=b.layers,look=layers.map(item)
    const photos=b.model?[]:await Promise.all(look.map(artwork))
    if(versions.get(el)!==version||!el.isConnected)return
    const ctx=el.getContext('2d')
    const [,paper,ink]=studioPapers[b.paper]
    ctx.setTransform(el.width/1080,0,0,el.height/1350,0,0)
    ctx.textAlign='left'
    ctx.fillStyle=paper
    ctx.fillRect(0,0,1080,1350)
    ctx.fillStyle=ink
    ctx.strokeStyle=ink+'55'
    ctx.lineWidth=2
    ctx.fillRect(62,64,956,3)
    ctx.font='italic bold 64px Georgia, serif'
    ctx.fillText('Fit Raho',65,157)
    ctx.font='bold 24px Arial, sans-serif'
    ctx.textAlign='right'
    ctx.fillText(b.model?'F I T T I N G   /   R O O M':'S T Y L E   /   S T U D I O',1015,146)
    ctx.textAlign='left'
    ctx.strokeRect(64,195,952,1)
    if(b.model&&look.length)drawFitting(ctx,look,b.model,ink)
    else layers.forEach((t,j)=>drawPiece(ctx,look[j],t.box,photos[j]))
    ctx.fillStyle=ink
    if(!look.length){
      ctx.textAlign='center'
      ctx.font='46px Georgia, serif'
      ctx.fillText(tr('Add a piece'),540,670,930)
      ctx.textAlign='left'
    }
    ctx.strokeRect(64,1160,952,1)
    ctx.font='48px Georgia, serif'
    ctx.fillText(tr(colourPlan(look).title),65,1260,660)
    const colours=[...new Set(look.map(x=>x.color))]
    colours.forEach((c,i)=>{
      ctx.beginPath()
      ctx.arc(981-(colours.length-1-i)*87,1243,35,0,2*Math.PI)
      ctx.fillStyle=palette[c]
      ctx.fill()
      ctx.stroke()
    })
    el.dataset.ready='true'
  }
  function shelf(){
    $('studioShelf').innerHTML=available.filter(x=>!filter||x.kind===filter).map(x=>
      '<button draggable="true" data-garment="'+x.id+'">'+pic(x)+'<span>'+itemLabel(x)+'</span></button>').join('')||'<p>No available pieces</p>'
    for(const btn of $('studioShelf').querySelectorAll('button')){
      btn.onclick=()=>add(+btn.dataset.garment,active)
      btn.ondragstart=e=>{e.dataTransfer.setData('application/x-fit-raho',btn.dataset.garment);e.dataTransfer.effectAllowed='copy'}
    }
  }
  function add(id,i){
    const x=available.find(y=>y.id===id)
    if(!x)return
    active=i
    board().layers=studioAdd(board().layers,x)
    selected=id
    refresh()
  }
  function switchView(value){
    fitting=value
    gesture=null
    refresh()
  }
  for(const kind of studioOrder){
    const group=document.createElement('optgroup')
    group.label=tr(kind)
    for(const x of available.filter(x=>x.kind===kind)){
      const option=document.createElement('option')
      option.value=String(x.id)
      option.setAttribute('translate','no')
      option.textContent=x.id<9?tr(x.name):x.name
      group.append(option)
    }
    if(group.children.length)$('fitSwap').append(group)
  }
  $('fitSwap').onchange=e=>{
    if(e.target.value!=='')add(+e.target.value,active)
    e.target.selectedIndex=0
  }
  $('fitSwap').disabled=!available.length
  $('fitView').onclick=()=>switchView(true)
  $('flatView').onclick=()=>switchView(false)
  $('fitFrame').onchange=e=>{frame=e.target.selectedIndex;refresh()}
  Array.from($('fitTones').children).forEach((btn,i)=>btn.onclick=()=>{tone=i;refresh()})
  $('fitTuck').onchange=e=>{board().tuck=e.target.checked;refresh()}
  function refresh(){
    $('heading').textContent=fitting?'Virtual fitting room':'Visual Style Studio'
    room.classList.toggle('fitting',fitting)
    $('flatView').setAttribute('aria-pressed',!fitting)
    $('fitView').setAttribute('aria-pressed',fitting)
    $('fitControls').hidden=!fitting
    $('fitQuick').hidden=!fitting
    for(const id of ['flatHint','flatPrivacy','tidy'])$(id).hidden=fitting
    $('fitFrame').selectedIndex=frame
    Array.from($('fitTones').children).forEach((btn,i)=>btn.setAttribute('aria-pressed',tone===i))
    $('fitTuck').disabled=!['Top','Bottom'].every(k=>board().layers.some(t=>t.kind===k))
    $('fitTuck').checked=!$('fitTuck').disabled&&!!board().tuck
    for(const b of boards){
      if(fitting)b.model={frame,tone,tuck:!!b.tuck}
      else delete b.model
    }
    say('')
    boards.forEach((b,i)=>{
      const el=canvas(i),look=b.layers.map(item)
      el.parentElement.classList.toggle('editing',i===active)
      el.previousElementSibling.setAttribute('aria-pressed',i===active)
      el.previousElementSibling.querySelector('span').textContent=i===active?'Editing':'Edit'
      el.setAttribute('aria-label',i?'B':'A')
      $('caption'+i).innerHTML=look.map(itemLabel).join(' · ')||'Add a piece'
      paint(el,b)
    })
    const b=board(),look=b.layers.map(item),analysis=colourPlan(look)
    $('studioPalette').innerHTML='<div class="line"><strong>'+analysis.title+'</strong><span class="dots">'+[...new Set(look.map(x=>x.color))].map(swatch).join('')+'</span></div><p>'+esc(analysis.note)+'</p>'
    $('studioLayers').innerHTML=look.map(x=>'<button data-layer="'+x.id+'" aria-pressed="'+(selected===x.id)+'">'+x.kind+'</button>').join('')
    for(const btn of $('studioLayers').children)btn.onclick=()=>{
      selected=+btn.dataset.layer
      refresh()
      canvas(active).focus({preventScroll:true})
    }
    for(const btn of $('papers').children)btn.setAttribute('aria-pressed',+btn.dataset.paper===b.paper)
    $('copyBoard').textContent=active?'B → A':'A → B'
    $('dropLayer').disabled=!selectedLayer()
    for(const id of ['pinBoard','exportBoard','shareBoard','copyBoard','tidy'])$(id).disabled=!look.length
    for(const btn of $('studioShelf').children)if(btn.dataset.garment)btn.setAttribute('aria-pressed',look.some(x=>x.id===+btn.dataset.garment))
  }
  function showPins(){
    $('studioPins').innerHTML=pins.map((p,i)=>'<div><button data-load="'+i+'" aria-label="Open card '+(i+1)+'"><canvas width="216" height="270"></canvas></button><button class="text" data-unpin="'+i+'">Remove</button></div>').join('')||'<p>Pin a card to keep it here.</p>'
    for(const btn of $('studioPins').querySelectorAll('[data-load]')){
      const p=pins[+btn.dataset.load]
      paint(btn.firstChild,p)
      btn.onclick=()=>{
        boards[active]=structuredClone(p)
        fitting=!!p.model
        if(fitting){frame=p.model.frame;tone=p.model.tone;board().tuck=p.model.tuck}
        selected=board().layers[0]?.id
        refresh()
        canvas(active).focus()
      }
    }
    for(const btn of $('studioPins').querySelectorAll('[data-unpin]'))btn.onclick=()=>{
      pins.splice(+btn.dataset.unpin,1)
      persist()
      showPins()
    }
  }
  function select(i){
    if(active!==i){
      active=i
      selected=board().layers[0]?.id
      refresh()
    }
  }
  boards.forEach((b,i)=>{
    const el=canvas(i)
    el.previousElementSibling.onclick=()=>select(i)
    el.ondragover=e=>e.preventDefault()
    el.ondrop=e=>{
      e.preventDefault()
      const id=e.dataTransfer.getData('application/x-fit-raho')
      if(id)add(+id,i)
    }
    function point(e){
      const r=el.getBoundingClientRect()
      return [(e.clientX-r.left)*1080/r.width,(e.clientY-r.top)*1350/r.height]
    }
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return
      select(i)
      if(fitting)return
      const [x,y]=point(e)
      const hit=board().layers.slice().reverse().find(({box:[cx,cy,size]})=>Math.abs(cx-x)<Math.min(275,size/2)&&Math.abs(cy-y)<size/2)
      if(!hit)return
      selected=hit.id
      gesture={pointer:e.pointerId,dx:hit.box[0]-x,dy:hit.box[1]-y,hit}
      el.setPointerCapture(e.pointerId)
      refresh()
    }
    el.onpointermove=e=>{
      if(gesture?.pointer!==e.pointerId)return
      const [x,y]=point(e)
      studioMove(gesture.hit,x+gesture.dx,y+gesture.dy)
      paint(el,boards[i])
    }
    el.onlostpointercapture=()=>{gesture=null}
    el.onkeydown=e=>{
      if(fitting){if(e.key==='Enter')select(i);return}
      const step={ArrowUp:[0,-20],ArrowDown:[0,20],ArrowLeft:[-20,0],ArrowRight:[20,0]}[e.key]
      if(!step)return
      e.preventDefault()
      select(i)
      const layer=selectedLayer()
      if(!layer)return
      studioMove(layer,layer.box[0]+step[0],layer.box[1]+step[1])
      paint(el,boards[i])
    }
  })
  $('studioFilter').onchange=e=>{filter=e.target.value;shelf();refresh()}
  for(const btn of $('papers').children)btn.onclick=()=>{board().paper=+btn.dataset.paper;refresh()}
  $('dropLayer').onclick=()=>{
    board().layers=board().layers.filter(t=>t.id!==selected)
    selected=board().layers[0]?.id
    refresh()
  }
  $('tidy').onclick=()=>{board().layers=studioLayout(board().layers);refresh()}
  $('copyBoard').onclick=()=>{boards[1-active]=structuredClone(board());active=1-active;refresh()}
  $('pinBoard').onclick=()=>{
    if(pins.length>=12)return say('Board full. Remove a card first.')
    const pin=structuredClone(board())
    delete pin.tuck
    pins.unshift(pin)
    if(!persist()){pins.shift();return say('Could not save card')}
    showPins()
    say('Pinned')
  }
  async function output(share){
    const el=canvas(active)
    if(el.dataset.ready!=='true')return say('Card loading. Try again.')
    return exportCard(el,fitting?'Fit-Raho-look.png':'Fit-Raho.png',share,say)
  }
  $('exportBoard').onclick=()=>output(false)
  $('shareBoard').hidden=!(navigator.share&&navigator.canShare)
  $('shareBoard').onclick=()=>output(true)
  shelf()
  refresh()
  showPins()
}

async function exportCard(el,name,share,say){
    try{
      const blob=await new Promise(resolve=>el.toBlob(resolve,'image/png'))
      if(!blob)throw Error()
      if(share){
        const file=new File([blob],name,{type:'image/png'})
        if(!navigator.canShare?.({files:[file]}))return say('Use Download PNG on this device.')
        await navigator.share({files:[file]})
      }else{
        const a=document.createElement('a')
        a.href=URL.createObjectURL(blob)
        a.download=name
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      }
    }catch(error){if(error.name!=='AbortError')say('Could not export. Try Lite mode.')}
}
