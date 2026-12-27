const $=id=>document.getElementById(id)
const paths={
 camera:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 closet:'M3 3h18v18H3zM12 3v18M9 11v2m6-2v2',
 saved:'M6 3h12v18l-6-4-6 4z',
 plus:'M5 12h14M12 5v14',close:'M5 5l14 14M19 5L5 19',
 Work:'M3 7h18v13H3zM8 7V4h8v3M3 12q9 4 18 0M12 13v2',
 Everyday:'M8 3l-6 4 3 5 2-1v10h10V11l2 1 3-5-6-4q-4 6-8 0z',
 Dinner:'M4 3v6q3 4 6 0V3M7 3v18M18 3q-5 3-4 11h4M18 3v18',
 Wedding:'M4 6a7 7 0 1 0 10 11M7 5l4-3 4 3-4 5zM11 15a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
 mix:'M3 6h2c7 0 7 12 14 12h2m-4-4 4 4-4 4M3 18h2q3 0 5-4M14 9q2-3 5-3h2m-4-4 4 4-4 4',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 edit:'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4',
 print:'M6 8V3h12v5M6 18H3V8h18v10h-3M6 14h12v7H6z'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const palette={Ivory:'#e3dac8',Sky:'#9baece',Wine:'#792438',Sand:'#c6a17b',Ink:'#283040',Blue:'#507194',Brown:'#713e2c',Black:'#282628',Olive:'#72764d',Rose:'#d39489'}
const names=['Ivory shirt','Striped Oxford','Wine tee','Sand trousers','Navy trousers','Blue jeans','Penny loafers','Black Oxfords','White sneakers']
const examples=()=>names.map((name,id)=>({name,id,kind:['Top','Bottom','Shoes'][Math.floor(id/3)],level:[3,2,1,2,3,1,2,3,1][id],available:true,color:Object.keys(palette)[id===8?0:id]||'Ivory',flat:true,long:id<2}))
const levels=['','Casual','Smart','Dressy']
const events={Everyday:1,Work:2,Dinner:2,Wedding:3}
const newDay=()=>({event:'Work',level:2,long:false,flat:false,lock:''})
const key='fit-myself.v1'
let data,storedRecord
try{storedRecord=localStorage.getItem(key);data=JSON.parse(storedRecord)}catch{}
function writeRecord(next){
  if(localStorage.getItem(key)!==storedRecord)throw Error('Data changed in another tab')
  const json=JSON.stringify(next)
  localStorage.setItem(key,json)
  storedRecord=json
}
window.addEventListener('storage',e=>{
  if((e.key===key||e.key===null)&&e.newValue!==storedRecord)location.reload()
})
data ||= {items:examples(),days:[newDay()],saved:[],index:0,focus:0,previous:''}
const {items,days,saved}=data
data.photos ||= {}
data.ratings ||= []
data.worn ||= []
let result,timer
const current=()=>days[data.index]
const ids=look=>look.map(x=>x.id).join('/')
function persist(){
  try{writeRecord(data);return true}
  catch{$('privacy').textContent='Storage unavailable. Changes are temporary.';return false}
}
function note(text){
  $('toast').textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>$('toast').textContent='',2800)
}
function itemLabel(x){return x.id<9?esc(x.name):'<bdi translate="no">'+esc(x.name)+'</bdi>'}
const garmentShapes={Top:paths.Everyday,Bottom:'M6 2h12l2 20h-6l-2-13-2 13H4z','One-piece':'M8 2l-3 3 2 4 2-1-5 14h16L15 8l2 1 2-4-3-3q-4 5-8 0z',Shoes:'M2 15l6-2 5-6 5 3 3-1 1 9H2z'}
function pic(x){
  const photo=data.photos[x.id]?.src || data.photos[x.id]
  const sample=x.id<9&&!displayPrefs.lite
  if(photo&&!displayPrefs.lite)return '<img alt="" class="pic shot '+(photo.startsWith('data:image/jpeg')?'':'cutout ')+x.kind+'" src="'+esc(photo)+'">'
  const prop=sample?'background-position:'+(x.id%3)*50+'% '+Math.floor(x.id/3)*50+'%':'color:'+palette[x.color]
  return '<span aria-hidden="true" class="pic '+x.kind+(sample?'':' custom')+'" style="'+prop+'">'+(sample?'':'<svg viewBox="0 0 24 24"><path d="'+garmentShapes[x.kind]+'"/></svg>')+'</span>'
}
function render(){
  persist()
  const d=current()
  result=planWithDNA(items,days,0,data.focus<days.length?data.focus:0,data.previous,data.profile,data.ratings)
  const look=result.looks[data.index]
  $('closet').innerHTML=icon('closet')+'Wardrobe'
  $('saved').innerHTML=icon('saved')+'Saved'+(saved.length?' ('+saved.length+')':'')
  drawIntro(d)
  $('tools').innerHTML=`<div class="line toolTitle"><h2>Style tools</h2>${colourButton()}</div><div class="toolGrid"><div class="personalTools">${profileBar(data.profile)}${groomingButton(d)}</div>${careButton()}<button id="shopping"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16l1 14H3L4 7ZM8 10V6a4 4 0 0 1 8 0v4"/></svg>Smart shopping<span class="sub">Should I buy this?</span><span aria-hidden="true">&rarr;</span></button><button id="fitting"><span aria-hidden="true">&#10023;</span>Virtual fitting room<span aria-hidden="true">&rarr;</span></button></div>`
  $('editor').innerHTML=`
    <div class="plannerCard"><div class="line"><span class="label">Outfit planner</span><button id="trip">My plan →</button></div>
    <div id="days">${days.map((day,i)=>`<button data-day="${i}" aria-pressed="${data.index===i}">Day ${i+1}${day.lock?icon('lock'):''}</button>`).join('')}
    ${days.length<3?'<button id="addDay" class="text">'+icon('plus')+'Add day</button>':''}</div>
    <div class="line"><h3>Occasion</h3>${days.length>1?'<button class="text" id="remove">Remove day</button>':''}</div>
    <div class="grid">${Object.keys(events).map(e=>`<button data-event="${e}" class="choice" aria-pressed="${!d.special&&d.event===e}">${icon(e)}${e}</button>`).join('')}</div>
    ${occasionControl(d)}${weatherControl(d)}<button id="forecast" class="outline"><span aria-hidden="true">&#9728;</span>Weather &amp; outfits<span aria-hidden="true">&rarr;</span></button><div class="checks">${dayFilter('long','Long sleeves',d)}${dayFilter('flat','Flat shoes',d)}</div>
    <div class="line"><span>${items.some(x=>x.id<9&&x.available)?items.some(x=>x.id>=9&&x.available)?'Includes samples':'Sample wardrobe':'My wardrobe'} · ${items.filter(x=>x.available).length} pieces</span><button class="text" id="edit">${icon('edit')} Edit pieces</button></div>
    <a class="jumpLook" href="#preview">Outfit preview<span aria-hidden="true"> ↑</span></a>${coachBar(d)}${recommendation(d,look)}</div>${journeyButton()}`
  let preview=$('preview')
  if(!look){
    const problem=result.conflict>=0?'Day '+(result.conflict+1)+' needs an available top and bottom or one-piece, plus shoes that meet its dress level and filters.':'Each day needs a different top or one-piece. Add a suitable piece or unlock a day.'
    preview.innerHTML=`<div class="empty"><button id="studio">Visual Style Studio</button><small>Plan needs attention</small><h2>No complete match</h2><p>${problem} Bottoms and shoes can repeat.</p>${insightLink(null,d)}${dnaActions(null)}<button id="mix" class="primary">Review wardrobe</button>${data.profile?'<p>Your profile rules still apply, including to locked looks.</p><button class="primary" id="review">Review style profile</button>':''}<button class="outline" id="unlock">Clear day filters & unlock all days</button></div>`
    return
  }
  let title={Everyday:'Off duty',Dinner:'After hours',Wedding:'The celebration',Work:'Office hours'}[d.event]
  if(d.special)title=d.special
  const savedHere=saved.some(s=>s.key===ids(look)&&s.event===d.event&&(s.special||"")===(d.special||""))
  preview.innerHTML=`<div class="line"><small>Day 0${data.index+1}　 /　 ${levels[d.level]} look</small>
    <button id="save" class="round" aria-pressed="${savedHere}" aria-label="${savedHere?'Unsave':'Save'} look">${icon('saved')}</button></div>
    <div class="stage">${look.map(pic).join('')}</div>
    <div class="caption"><div class="line"><h2>${title}</h2><button class="outline" aria-pressed="${!!d.lock}" id="pin">${icon('lock')}${d.lock?'Unlock':'Lock look'}</button></div>
    <p>${look.map(itemLabel).join(' · ')}</p><div class="lookActions"><button class="primary" id="mix">${look?d.lock?icon('lock')+'Unlock to change':icon('mix')+'Try another look':'Review wardrobe'}</button><button id="studio"><span aria-hidden="true">&#10023;</span>Visual Style Studio</button></div>${d.lock?'':'<button id="swap" class="text">Swap one piece →</button>'}${feedbackBar(look,d)}${dnaActions(look)}${styleNotes(look,d,data.profile)}</div>`
}
function modal(title,html){
  $('inside').innerHTML='<div class="line"><h2 id="heading">'+title+'</h2><button aria-label="Close" class="round" id="close">'+icon('close')+'</button></div>'+html
  if(!$('modal').open)$('modal').showModal()
  $('modal').scrollTop=0
}
function wardrobe(){
  modal('Wardrobe',`<p>Add a photo or enter details by hand. Tick pieces to use in your plan. Hide samples to use only your own clothes.</p>
    <button id="scanCloset" class="primary">${icon('camera')}Scan wardrobe</button>
    <button id="new" class="outline">${icon('plus')}Add a piece</button>
    <div class="line"><h3>Available pieces</h3><button class="text" id="samples">${items.some(x=>x.id<9&&x.available)?'Hide':'Use'} samples</button></div>
    ${[...items].sort((a,b)=>Number(b.id>=9)-Number(a.id>=9)).map(x=>`<div class="line entry"><label><input data-toggle="${x.id}" type="checkbox" ${x.available?'checked':''}>${pic(x)}<span style="overflow-wrap:anywhere">${itemLabel(x)}<br><small>${levels[x.level]} · ${x.kind}</small></span></label>
    ${x.id>=9?'<button class="text" data-edit="'+x.id+'">Edit</button>':''}</div>`).join('')}
    <button class="primary" id="done">See plan</button>`)
}
function pieceFields(x,quick=false){
  const list=(opts,v)=>opts.map(k=>'<option '+(v===k?'selected':'')+'>'+k+'</option>').join('')
  return `    ${x.id||quick?'':'<label>Garment shortcut<select name="template"><option value="">Choose a template</option></select></label>'}
    <label>Piece name<input required maxlength="44" name="title" placeholder="e.g. Olive linen shirt" value="${esc(x.name)}"></label>
    <label>Category<select id="kind" name="kind">${list(['Top','Bottom','Shoes','One-piece'],x.kind)}</select></label>
    <div class="grid"><label>Colour<select name="color">${list(Object.keys(palette),x.color)}</select></label>
    <label>Dress level<select name="level">${list(levels.slice(1),levels[x.level])}</select></label></div>
    ${quick?'<details class="scanExtras"><summary>Style / Fit / Fabric</summary>':''}<label>Style<select name="style">${list(['Unspecified',...styles],x.style)}</select></label>
    <div id="materials" class="grid"><label>Fit<select name="fit">${list(['Unspecified',...fits],x.fit)}</select></label>
    <label>Fabric<select name="fabric">${list(['Unspecified',...fabrics],x.fabric)}</select></label></div>
    ${quick?'</details>':''}<div id="traits"></div>${quick?'':'<p>Dressier pieces can also appear in casual looks.</p>'}
`
}
function setupPieceFields(form,x){
  const traits=()=>{
    const k=$('kind').value
    $('materials').hidden=k==='Shoes'
    $('traits').innerHTML=k==='Bottom'?'':'<label><input type="checkbox" name="trait" '+((k==='Shoes'?x.flat:x.long)?'checked':'')+'>'+(k==='Shoes'?'Flat shoes':'Long sleeves')+'</label>'
    if(['Bottom','One-piece'].includes(k))$('traits').insertAdjacentHTML('beforeend','<label><input type="checkbox" name="full" '+(x.full?'checked':'')+'>Full length</label>')
  }
  $('kind').onchange=traits
  traits()
  if(form.elements.template)garmentTemplates(form)
}
function readPieceForm(f){
  const kind=f.get('kind')
  return {name:f.get('title').trim(),kind,available:true,color:f.get('color'),level:levels.indexOf(f.get('level')),
    style:f.get('style'),fit:kind==='Shoes'?'':f.get('fit'),fabric:kind==='Shoes'?'':f.get('fabric'),
    full:f.has('full'),flat:kind==='Shoes'&&f.has('trait'),long:kind!=='Shoes'&&f.has('trait')}
}
function piece(x={name:'',kind:'Top',color:'Ink',level:2,flat:true,long:false}){
  modal(x.id?'Edit piece':'Add a piece',`<form id="piece">
    <div class="photoPanel"><div id="imageBox"></div><div>
      <small>On this device</small>
      <input type="file" id="upload" accept="image/jpeg,image/png,image/webp" hidden>
      <button type="button" class="outline" id="pick">Add photo</button>
      <button type="button" class="outline" hidden id="background"></button><button type="button" class="text" id="discard">Remove photo</button>
      <span class="sub" id="photoStatus" role="status">Centre one piece on a plain, contrasting background. Leave space around it.</span>
    </div></div>
    ${pieceFields(x)}
    <p id="storageError" role="alert"></p><button id="storePiece" class="primary">Save piece</button></form>
    ${x.id?'<button id="delete" class="text">Remove piece</button>':''}<button id="back" class="text">Back to wardrobe</button>`)
  setupPieceFields($('piece'),x)
  const photoDraft=setupPhoto({id:x.id,photo:data.photos[x.id]})
  $('piece').onsubmit=e=>{
    e.preventDefault()
    const details=readPieceForm(new FormData(e.target))
    if(!details.name){e.target.elements.title.value='';e.target.reportValidity();return}
    if($('storePiece').disabled)return
    const original={...x}
    const wasNew=!x.id
    if(wasNew){x.id=Date.now();items.push(x)}
    const before=data.photos[x.id]
    const draft=photoDraft()
    if(draft)data.photos[x.id]=draft
    else delete data.photos[x.id]
    Object.assign(x,details)
    if(draft || before){
      try{writeRecord(data)}
      catch{
        if(before)data.photos[x.id]=before
        else delete data.photos[x.id]
        if(wasNew){items.pop();delete x.id}
        else Object.assign(x,original)
        $('storageError').textContent='Unable to save. Check browser storage or remove the photo and retry.'
        return
      }
    }
    invalidate(x.id)
    render();wardrobe()
  }
  if(x.id)$('delete').onclick=()=>{
    if(data.comfort)data.comfort=data.comfort.filter(row=>row.id!==x.id)
    data.worn=data.worn.filter(w=>!w.parts.some(item=>item.id===x.id))
    data.ratings=data.ratings.filter(r=>!r.parts.some(item=>item.id===x.id));data.packed=data.packed?.filter(id=>id!==x.id);delete data.photos[x.id];items.splice(items.indexOf(x),1);invalidate(x.id);render();wardrobe()
  }
}
function invalidate(id){
  if(data.journey&&!items.some(x=>x.id===id))for(const [date,entry] of Object.entries(data.journey.journal)){
    entry.ids=entry.ids.filter(x=>x!==id)
    if(!entry.ids.length&&!entry.text)delete data.journey.journal[date]
  }
  if(data.studioPins)data.studioPins=data.studioPins.map(p=>({...p,layers:studioRestore(p.layers,items)})).filter(p=>p.layers.length)
  for(const d of days)if(d.lock.split('/').includes(String(id)))d.lock=''
  data.previous='';data.focus=0
}
function applyReplacement(next){
  const index=data.index,d=current()
  result.looks.forEach((outfit,i)=>{days[i].preferred=ids(outfit)})
  d.lock=ids(next)
  d.preferred=d.lock
  data.previous=''
  data.focus=index
  $('modal').close()
  render()
  note('Piece swapped · Day '+(index+1)+' locked')
}
function swapPiece(slot=0){
  const d=current(),index=data.index,look=result.looks[index]
  if(!look||d.lock)return
  const options=replacements(items,result.looks,index,slot,d,data.profile)
  modal('Swap one piece',`<p>Choose a replacement for Day ${index+1}. This locks the updated outfit. The rest of your plan stays in place.</p>
    <div class="tripTabs">${look.map((x,i)=>`<button data-slot="${i}" aria-pressed="${i===slot}">${esc(x.kind)}</button>`).join('')}</div>
    <div class="row entry">${pic(look[slot])}<span><small>Wearing now</small>${itemLabel(look[slot])}</span></div>
    ${options.length?options.map((x,i)=>`<button class="dayTile replacement" data-choice="${i}">${pic(x)}<span>${itemLabel(x)}<span class="sub">${x.id<9?'Sample · ':''}${levels[x.level]} · ${esc(x.color)}</span></span><span>Use →</span></button>`).join(''):'<p>No other available piece in this category fits the day, your preferences and your other outfits.</p><button class="outline" id="edit">Review wardrobe</button>'}`)
  $('inside').querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>swapPiece(+b.dataset.slot))
  $('inside').querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
    const next=look.slice()
    next[slot]=options[+b.dataset.choice]
    applyReplacement(next)
  })
}

function savedLooks(){
  modal('Saved looks',saved.length?'<p>Snapshots saved on this browser. Details stay as saved. Photos follow the wardrobe and disappear if you remove them.</p>'+saved.map((s,i)=>`<div class="entry"><div class="line"><strong>${esc(s.special||s.event)}</strong><button class="text" data-unsave="${i}">Remove</button></div><div class="row">${s.look.map(pic).join('')}</div>${s.look.map(itemLabel).join(' · ')}</div>`).join(''):'<p>Use the bookmark on a look to keep it here.</p>')
}
function help(){
  modal('How it works','<p>Start with nine examples. In Wardrobe, hide the samples and enter your own pieces. Use Scan wardrobe for multiple photos, one garment per photo. Shape and colour estimates work best on a contrasting plain surface. Compare the cutout with the original before saving. Only the chosen image is kept. When a shape is detected, the category you save helps classify similar pieces on this browser. Remove the photo to forget that example. Photos are resized and stored in this browser. Removing a photo also removes it from saved looks.</p><p>Everyday accepts casual or dressier pieces. Work and dinner start at smart. Wedding uses dressy pieces. Always check the host’s instructions.</p><p>Try another look cycles through suitable combinations. Lock favourites before changing another day. Changing an occasion or filter unlocks that day. The planner compares all days together and favours your own clothes. Style insights lets you preview colour choices, find wardrobe gaps and review patterns in your ratings.</p><p>Hair &amp; grooming uses your choices for each day. Compare styling ideas, download a note for a stylist or include a reminder in My plan. Your grooming preferences are excluded from the guest guide.</p><p>Daily routine tracks your check-ins by local date. Manage habits and export reminders under Habits. Delete your routine separately in Progress.</p><p>Enter weather for each day. The coach uses the selected conditions and your last 30 ratings to rank available looks. Clear feedback in the coach. A locked outfit stays fixed. All calculations run on this device. Clearing site data removes your wardrobe and saved looks. Anyone with this browser profile can see them.</p><button id="reset" class="outline">Reset local data</button>')
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const d=current(),look=result.looks[data.index],a=btn.dataset
  if(a.vote && look){delete d.preferred;return rateLook(look,d,Number(a.vote))}
  if(a.day!==undefined)data.index=Number(a.day)
  else if(a.event){delete d.special;delete d.preferred;Object.assign(d,{event:a.event,level:events[a.event],lock:''});data.previous='';data.focus=0}
  else if(a.edit)return piece(items.find(x=>x.id===Number(a.edit)))
  else if(a.unsave!==undefined){saved.splice(Number(a.unsave),1);render();return savedLooks()}
  else switch(btn.id){
    case 'styleMemory':return openMemory()
    case 'guide':case 'guideAgain':return openGuide()
    case 'scanCloset':return scanCloset()
    case 'dockCloset':return wardrobe()
    case 'journey':return openJourney()
    case 'fitting':return openStudio(true)
    case 'studio':return openStudio()
    case 'colourLab':return openColours()
    case 'shopping':return openShopping()
    case 'dna':return openDNA()
    case 'wear':if(look)wearToday(look,d);return
    case 'groom':return openGroom()
    case 'insights':return openInsights(look?'palette':'closet')
    case 'care':return openCare()
    case 'occasionOptions':return openOccasion()
    case 'dailyPick':return previewPick()
    case 'quickPlan':case 'trip':return showTrip()
    case 'forecast':return openForecast()
    case 'coach':return openCoach()
    case 'profile':case 'personalise':case 'review':return startProfile()
    case 'addDay': days.push({...newDay(),event:'Everyday',level:1});data.index=days.length-1;data.previous='';data.focus=0;break
    case 'remove':days.splice(data.index,1);data.index=Math.min(data.index,days.length-1);break
    case 'edit':case 'closet':case 'back':return wardrobe()
    case 'new':return piece()
    case 'saved':return savedLooks()
    case 'help':return help()
    case 'swap':return swapPiece()
    case 'pin':d.lock=d.lock?'':ids(look);break
    case 'save':{
      const i=saved.findIndex(x=>x.key===ids(look)&&x.event===d.event&&(x.special||"")===(d.special||""))
      if(i<0)saved.push({key:ids(look),event:d.event,special:d.special,look:structuredClone(look)})
      else saved.splice(i,1)
      note(i<0?'Look saved':'Removed from saved')
      break
    }
    case 'samples':{
      const show=!items.some(x=>x.id<9&&x.available)
      for(const x of items)if(x.id<9){x.available=show;invalidate(x.id)}
      render();return wardrobe()
    }
    case 'unlock':days.forEach(day=>delete day.preferred);days.forEach(day=>Object.assign(day,{flat:false,long:false,modest:false,lock:''}));break
    case 'mix':{
      if(!look)return wardrobe()
      if(d.lock){d.lock='';break}
      const alternative=planWithDNA(items,days,0,data.index,ids(look),data.profile,data.ratings).looks[data.index]
      if(ids(alternative)===ids(look))note('Only one match for these settings')
      else {data.focus=data.index;data.previous=ids(look)}
      break
    }
    case 'reset':return modal('Reset this browser?','<p>This clears your colour comparison, journey, journal, mood board, shopping shortlist, budget, wear history, daily routines and history, grooming plans, tasks, packing checks, feedback, profile, photos, pieces, saved looks and day plan.</p><button id="confirm" class="primary">Clear and start again</button>')
    case 'confirm':try{localStorage.removeItem(key);localStorage.removeItem("raho.language");localStorage.removeItem("raho.lite");localStorage.removeItem("raho.theme");localStorage.removeItem("raho.guide")}catch{}location.reload();return
    case 'close':case 'done':return $('modal').close()
    default:return
  }
  render()
  if(btn.id)$(btn.id)?.focus({preventScroll:true})
  else if(a.event||a.day!==undefined)document.querySelector(a.event?'[data-event="'+a.event+'"]':'[data-day="'+a.day+'"]')?.focus({preventScroll:true})
})
document.addEventListener('change',e=>{
  const t=e.target
  if(t.id==='weather'){delete current().preferred;current().weather=t.value;data.previous='';data.focus=data.index;render();$('weather').focus();return}
  if(t.dataset.toggle!==undefined){
    const id=Number(t.dataset.toggle)
    items.find(x=>x.id===id).available=t.checked
    invalidate(id)
    $('samples').textContent=items.some(x=>x.id<9&&x.available)?'Hide samples':'Use samples'
    render()
  }else if(['long','flat'].includes(t.id)){
    delete current().preferred;current()[t.id]=t.checked;current().lock='';data.previous='';data.focus=0;render();$(t.id).focus({preventScroll:true})
  }
})
render()

document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCareDate()})
window.addEventListener('focus',refreshCareDate)

queueCareRefresh()
