// Compare only saved photos. A matching outline is a review hint, never proof.
function scanMatch(guess,kind,color,closet,photos){
  let nearest,limit=.18
  for(const x of closet){
    const saved=photos[x.id]
    if(x.id<9||!saved)continue
    const src=saved.src||saved
    if(src===guess.photo||src===guess.cutout)return {x,exact:true}
    if(x.kind!==kind||x.color!==color||!guess.vector||saved.vector?.length!==8)continue
    const distance=Math.hypot(...guess.vector.map((n,i)=>n-saved.vector[i]))
    if(distance<limit){limit=distance;nearest={x,exact:false}}
  }
  return nearest
}
if(typeof module!=='undefined')module.exports=scanMatch

function scanCloset(){
  const accept='accept="image/jpeg,image/png,image/webp"'
  modal('Scan wardrobe',`<div class="scanIntro">
    <small>On this device</small>
    <h3>One piece per photo</h3>
    <p>Centre one piece on a plain, contrasting background. Leave space around it.</p>
    <button class="primary" id="scanPick">${icon('plus')}Choose photos</button>
    <input hidden id="scanFiles" type="file" multiple ${accept}>
    <button class="outline" id="scanCamera">${icon('camera')}Take a photo</button>
    <input hidden id="scanCapture" type="file" capture="environment" ${accept}>
    <p class="sub">Choose up to 12 photos. Review and save each piece separately.</p>
    <p role="alert" id="scanError"></p>
    <button class="text" id="back">Back to wardrobe</button></div>`)
  for(const [btn,id] of [['scanPick','scanFiles'],['scanCamera','scanCapture']]){
    const input=$(id)
    $(btn).onclick=()=>input.click()
    input.onchange=()=>{
      const files=Array.from(input.files)
      input.value=''
      if(files.length>12){$('scanError').textContent='Choose 12 photos or fewer.';return}
      if(files.length)reviewScans(files)
    }
  }
}

function reviewScans(files){
  let index=0,count=0
  const host=$('modal')
  const next=async()=>{
    if(index===files.length){
      modal('Scan wardrobe','<h3 role="status">Pieces saved · '+count+'</h3><button class="primary" id="back">Back to wardrobe</button><button class="outline" id="scanCloset">Scan more</button>')
      return
    }
    modal('Scan wardrobe',`<div class="scanProgress"><small role="status">Photos · ${index+1} / ${files.length}</small><span class="sub">Pieces saved · ${count}</span></div>
      <progress class="scanMeter" value="${index+1}" max="${files.length}" aria-label="Photos"></progress>
      <section id="scanReview"><p role="status">Checking shape and colour…</p></section>
      <button class="text" id="scanSkip">Skip photo</button><button class="text" id="back">Back to wardrobe</button>`)
    const section=$('scanReview')
    const advance=()=>{index++;next()}
    $('scanSkip').onclick=advance
    const active=()=>section.isConnected&&host.open
    let g
    try{
      const examples=items.filter(x=>data.photos[x.id]?.vector).map(x=>({kind:x.kind,vector:data.photos[x.id].vector}))
      g=await readPiece(files[index],examples)
    }catch{
      if(active())section.innerHTML='<p role="alert">Cannot read photo. Use JPEG, PNG or WebP up to 16 MB.</p>'
      return
    }
    if(!active())return
    const defaults={name:'',kind:g.kind||'Top',color:g.color||'Ink',level:2}
    section.innerHTML=`<form id="scanForm">
      <div class="scanStage"><img alt="Piece preview" id="scanImage"><div>
        <small>${g.color&&g.kind?'Suggested':'Check details'}</small>
        <h3 id="scanTag"></h3>
        <button type="button" class="text" id="scanToggle" ${g.cutout?'':'hidden'}></button>
      </div></div>
      <div id="scanMatch" role="status"></div>
      ${pieceFields(defaults,true)}
      <p role="alert" id="scanSaveError"></p>
      <button class="primary" id="scanSave">Save piece</button></form>`
    const form=$('scanForm'),fields=form.elements
    setupPieceFields(form,defaults)
    for(const [field,value] of [['kind',g.kind],['color',g.color]]){
      if(value)continue
      const select=fields[field]
      select.add(new Option(displayPrefs.translate('Choose'),'',true,true),0)
      select.required=true
      select.value=''
    }
    let cut=!!g.cutout,auto=''
    function preview(){
      $('scanImage').src=cut?g.cutout:g.photo
      $('scanToggle').textContent=cut?'Use original':'Remove background'
    }
    $('scanToggle').onclick=()=>{cut=!cut;preview()}
    preview()
    function update(){
      const kind=fields.kind.value,color=fields.color.value
      const label=[color,kind].filter(Boolean).map(displayPrefs.translate).join(' · ')
      $('scanTag').innerHTML=(color?swatch(color):'')+esc(label)
      if(!fields.title.value||fields.title.value===auto){
        auto=color&&kind?label.replace(' · ',' '):''
        fields.title.value=auto
      }
      const match=scanMatch(g,kind,color,items,data.photos)
      $('scanMatch').innerHTML=match?'<div class="scanWarning">'+pic(match.x)+'<div><strong>'+(match.exact?'Photo already saved':'Similar piece')+'</strong><br>'+itemLabel(match.x)+'</div></div>':''
      $('scanSave').textContent=match?'Save another copy':'Save piece'
    }
    form.addEventListener('change',e=>{if(['kind','color'].includes(e.target.name))update()})
    update()
    form.onsubmit=e=>{
      e.preventDefault()
      if(!active())return
      const detail=readPieceForm(new FormData(form))
      if(!detail.name){fields.title.value='';fields.title.reportValidity();return}
      if(items.length>=1000){$('scanSaveError').textContent='Wardrobe full';return}
      let id=Date.now()
      while(items.some(x=>x.id===id))id++
      const item={id,...detail}
      const photos={...data.photos,[id]:{src:cut?g.cutout:g.photo,vector:g.vector}}
      try{writeRecord({...data,items:[...items,item],photos,previous:'',focus:0})}
      catch{$('scanSaveError').textContent='Storage unavailable. Skip this photo or free space and retry.';return}
      items.push(item)
      data.photos=photos
      data.previous=''
      data.focus=0
      count++
      render()
      advance()
    }
  }
  next()
}
