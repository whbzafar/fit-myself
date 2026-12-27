const tripOccasions=typeof module==='undefined'?occasions:require('./occasions')
// Packing entries follow stable garment IDs even as the planner changes days.
function packingList(looks){
  const map=new Map()
  looks.forEach((look,i)=>look.forEach(piece=>{
    if(!map.has(piece.id))map.set(piece.id,{piece,used:[]})
    map.get(piece.id).used.push(i+1)
  }))
  return [...map.values()]
}
function downloadPlan(file,text,type='text/plain'){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}))
  a.download=file
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function showTrip(tab='pack'){
  const looks=result.looks
  const entries=packingList(looks)
  const tools=[...new Set(days.map(d=>selectedGroom(d)?.tool).filter(Boolean))]
  data.packed ||= []
  const count=entries.filter(e=>data.packed.includes(e.piece.id)).length
  const repeat=looks.flat().length-entries.length
  const dayTiles=days.map((d,i)=>`<button class="dayTile" data-jump="${i}">
    <span><small>Day 0${i+1}</small><strong>${esc(d.special||d.event)}</strong><span class="sub">${esc(d.weather||levels[d.level])}</span></span>
    <span class="row">${looks[i]?.map(pic).join('')||'Review'}</span>›</button>`).join('')
  modal('My plan',`<div class="tripTabs">${[['pack','Pack'],['prep','Prepare'],['guest','Guest guide']].map(([k,t])=>`<button data-tab="${k}" aria-pressed="${tab===k}">${t}</button>`).join('')}</div><section id="planBody"></section>`)
  const body=$('planBody')
  $('inside').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>showTrip(b.dataset.tab))
  if(tab==='prep')return showPrep(body)
  if(tab==='guest')return showGuest(body)
  body.innerHTML=dayTiles
  body.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{
    data.index=+b.dataset.jump
    $('modal').close()
    render()
    $('days').querySelector('[aria-pressed=true]').focus()
  })
  if(!entries.length){
    body.insertAdjacentHTML('beforeend','<p>Resolve the outfit conflict in your planner to generate a complete list. You can still prepare or make a guest guide.</p>')
    return
  }
  body.insertAdjacentHTML('beforeend',`<div class="packingHead"><small>${entries.length} unique pieces · ${repeat} repeat uses</small>
    <div id="packCount" role="status">${count} of ${entries.length} packed</div><progress id="packMeter" aria-label="Packing progress" max="${entries.length}" value="${count}"></progress></div>
    ${entries.some(e=>e.piece.id<9)?'<p class="sub">Includes examples. Hide samples in Wardrobe to pack only your clothes.</p>':''}
    ${entries.map(({piece:x,used},i)=>`<label class="entry packItem"><input type="checkbox" data-pack="${i}" ${data.packed.includes(x.id)?'checked':''}>${pic(x)}<span>${itemLabel(x)}<span class="sub">${x.id<9?'Sample · ':''}Day ${used.join(' + ')}</span></span></label>`).join('')}
    ${tools.length?'<p><b>Grooming extras</b> · '+tools.map(esc).join(' · ')+'</p>':''}
    <button id="downloadList" class="primary">Download packing list</button>
    <button class="text" id="unpack">Reset packing checks</button>`)
  body.querySelectorAll('[data-pack]').forEach(box=>box.onchange=()=>{
    const id=entries[+box.dataset.pack].piece.id
    data.packed=data.packed.filter(x=>x!==id)
    if(box.checked)data.packed.push(id)
    const done=entries.filter(e=>data.packed.includes(e.piece.id)).length
    $('packCount').textContent=done===entries.length?'All packed!':done+' of '+entries.length+' packed'
    $('packMeter').value=done
    persist()
  })
  $('unpack').onclick=()=>{data.packed=[];persist();showTrip()}
  const tr=displayPrefs.translate
  const pieceText=x=>x.id<9?tr(x.name):x.name
  $('downloadList').onclick=()=>downloadPlan('Fit-Raho-packing.txt',[
    'FIT RAHO  /  '+tr('My packing list'),'',
    ...days.map((d,i)=>tr('Day')+' '+(i+1)+' · '+tr(d.special||d.event)+' · '+looks[i].map(pieceText).join(' + ')),'',
    ...entries.map(({piece:x,used})=>(data.packed.includes(x.id)?'[x] ':'[ ] ')+pieceText(x)+(x.id<9?' ('+tr('sample')+')':'')+' — '+tr('Day')+' '+used.join(', ')),
    ...tools.map(t=>'[ ] '+t+' ('+tr('grooming')+')')
  ].join('\n'))
}
function dateShift(iso,n){
  const dt=new Date(iso+'T12:00:00Z')
  dt.setUTCDate(dt.getUTCDate()+n)
  return dt.toISOString().slice(0,10)
}
function prepTasks(plan){
  const all=[]
  plan.forEach((d,i)=>{
    const add=(offset,label)=>all.push({label,day:i+1,event:d.event,offset:i+offset})
    if(d.event==='Wedding')add(-7,'Confirm the dress code and arrange any alterations')
    add(-2,'Check fit, laundry and repairs')
    add(-1,'Lay out clothes, shoes and accessories')
    if(d.weather==='Rain')add(-1,'Pack an umbrella and check shoe grip')
    if(d.weather==='Cold')add(-1,'Choose a warm outer layer')
    if(d.weather==='Hot')add(-1,'Check fabric weight and breathability')
    if(d.groom?.schedule)add(0,'Set aside time for hair and grooming')
    if(!d.special)add(0,prepTips[d.event])
    for(const tip of tripOccasions.tips(d))add(0,tip)
  })
  return all.sort((a,b)=>a.offset-b.offset)
}
function calendarFile(start,tasks,stamp){
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Fit Raho//Preparation//EN','CALSCALE:GREGORIAN']
  for(const t of tasks){
    const date=dateShift(start,t.offset)
    const summary=('Fit Raho · '+t.event+' · '+t.label).replace(/\\/g,'\\\\').replace(/[\r\n]+/g,' ').replace(/([,;])/g,'\\$1')
    let folded='SUMMARY:'
    let bytes=8
    for(const ch of summary){
      const size=new TextEncoder().encode(ch).length
      if(bytes+size>74){folded+='\r\n ';bytes=1}
      folded+=ch;bytes+=size
    }
    const id=Array.from(t.day+'-'+t.event+'-'+t.label).reduce((a,ch)=>(31*a+ch.codePointAt(0))>>>0,0)
    lines.push('BEGIN:VEVENT','UID:'+date+'-'+id+'@fitraho.local','DTSTAMP:'+stamp,
      'DTSTART;VALUE=DATE:'+date.replaceAll('-',''),'DTEND;VALUE=DATE:'+dateShift(date,1).replaceAll('-',''),
      'TRANSP:TRANSPARENT',folded,'END:VEVENT')
  }
  return [...lines,'END:VCALENDAR',''].join('\r\n')
}
function prepKey(t){return JSON.stringify([data.start||'',t.offset,t.day,t.event,t.label])}
function showPrep(body){
  data.tasks ||= []
  data.finished ||= []
  body.innerHTML=`<p>Pick the date of Day 1. Days run consecutively. Changing the date starts a fresh checklist.</p>
    <label class="weather">Start date<input type="date" id="tripDate" min="1900-01-01" max="9998-12-31" value="${esc(data.start||'')}"></label>
    <form id="routine"><label>Personal task<input required maxlength="80" placeholder="e.g. Hair appointment" name="task"></label>
    <div class="row"><select aria-label="When" name="offset"><option value="-7">One week before</option><option value="-2">Two days before</option><option value="-1" selected>Day before</option>${days.map((_,i)=>'<option value="'+i+'">Day '+(i+1)+'</option>').join('')}</select><button class="outline">Add</button></div></form>
    <div id="taskList"></div><button class="primary" id="ical">Download calendar</button>
    <span class="sub">Import the .ics file into your calendar. It includes unfinished tasks, including any personal tasks you add.</span>`
  function paint(){
    const tasks=[...prepTasks(days),...data.tasks.filter(t=>t.offset<days.length)].sort((a,b)=>a.offset-b.offset)
    const key=prepKey
    const pending=()=>tasks.filter(t=>!data.finished.includes(key(t)))
    const refresh=()=>{
      $('ical').disabled=!data.start||!pending().length
      $('ical').textContent=!data.start?'Choose a date to export':pending().length?'Download calendar ('+pending().length+')':'All tasks complete'
    }
    $('taskList').innerHTML=tasks.map((t,i)=>{
      const date=data.start?dateShift(data.start,t.offset):t.offset<0?-t.offset+' days before Day 1':'Day '+(t.offset+1)
      return `<div class="line entry"><label><input type="checkbox" data-task="${i}" ${data.finished.includes(key(t))?'checked':''}><span><small>${date} · ${esc(t.event)}</small>${esc(t.label)}</span></label>${t.personal?'<button class="text" data-drop="'+i+'">Remove</button>':''}</div>`
    }).join('')
    $('taskList').querySelectorAll('[data-task]').forEach(b=>b.onchange=()=>{
      const id=key(tasks[+b.dataset.task])
      data.finished=data.finished.filter(k=>k!==id)
      if(b.checked)data.finished.push(id)
      persist();refresh()
    })
    $('taskList').querySelectorAll('[data-drop]').forEach(b=>b.onclick=()=>{
      const t=tasks[+b.dataset.drop]
      data.tasks=data.tasks.filter(a=>a!==t)
      data.finished=data.finished.filter(k=>k!==key(t))
      persist();paint()
    })
    refresh()
    $('ical').onclick=()=>downloadPlan('Fit-Raho.ics',calendarFile(data.start,pending(),new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'),'text/calendar')
  }
  $('tripDate').onchange=e=>{
    if(!e.target.validity.valid){e.target.reportValidity();e.target.value=data.start||'';return}
    data.start=e.target.value;data.finished=[];data.packed=[];persist();drawIntro(current());paint()
  }
  $('routine').onsubmit=e=>{
    e.preventDefault()
    const form=e.target.elements,label=form.task.value.trim(),offset=Number(form.offset.value)
    if(!label)return
    if(!data.tasks.some(t=>t.label===label&&t.offset===offset))data.tasks.push({label,offset,personal:true,event:'Personal'})
    form.task.value='';persist();paint()
  }
  paint()
}

// Deliberately allow only public event fields. No garment, photo or profile data.
function guestGuide(plan,heading,notes,start,includeDetails=false){
  const safe=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
  const cards=plan.map(({event,weather,level,special,venue},i)=>{
    const label=special?(includeDetails?special:'Occasion'):event
    const venueLabel=includeDetails&&venue?' · '+venue:''
    const detail=special?'Follow the invitation and check any venue dress requirements.':({Everyday:'Choose an easy outfit you can move in.',Work:'Choose smart separates or a polished one-piece.',Dinner:'Try smart separates with one accent colour.',Wedding:'Confirm the dress code and reserved colours with the hosts.'})[event]
    const tip=({Hot:'Consider light fabrics.',Rain:'Bring an umbrella and check shoe grip.',Cold:'Bring a warm layer.',Mild:'Keep a light layer handy.'})[weather]
    return `<section><small>${start?dateShift(start,i):'Day 0'+(i+1)} · ${['','Casual','Smart','Dressy'][level]}</small><h2>${safe(label+venueLabel)}</h2><p>${safe(detail)} ${tip?safe(tip):''}</p></section>`
  }).join('')
  return `<article class="invite"><small>✧　FIT RAHO　 /　 GUEST GUIDE</small><h1>${safe(heading||'What to wear')}</h1>${notes?'<p>'+safe(notes)+'</p>':''}${cards}<footer>Outfit suggestions · Follow the host’s instructions first.</footer></article>`
}
const inviteCSS='.invite{font:15px/1.55 system-ui;color:#492231;background:#fbf4e9;border:1px solid #e3d2c1;padding:clamp(18px,5vw,40px);border-radius:20px;overflow-wrap:anywhere;max-width:480px;margin:16px auto}.invite small{font:bold 11px system-ui;color:#8a4b37;letter-spacing:1px}.invite h1,.invite h2{font:normal 32px/1.12 Georgia;margin:9px 0}.invite h1{font-size:39px;font-style:italic}.invite p{margin:8px 0 14px;color:#584d46;white-space:pre-line}.invite section,.invite footer{border-top:1px solid #ddc7ac;margin-top:16px;padding-top:16px}.invite footer{font-size:12px;width:100%;display:block;color:#655550;padding-bottom:0}'
function showGuest(body){
  body.innerHTML=`<style>${inviteCSS}</style><p>Make a guest guide for every day in this plan. Only the preview below is shared. Leave personal details out of your message.</p>
    <form id="guideForm"><label>Title<input id="occasionTitle" maxlength="60" placeholder="What to wear"></label>
    <label>Note for guests<input id="guestNote" maxlength="180" placeholder="e.g. Garden venue, avoid narrow heels"></label>
    ${days.some(d=>d.special||d.venue)?'<label><input type="checkbox" id="showEvent">Include event and venue</label>':''}
    ${data.start?'<label><input type="checkbox" id="showDates">Include dates</label>':''}</form>
    <div id="guestPreview"></div>
    <button id="shareText" class="primary">Copy guest guide</button>
    <button id="guideFile" class="outline">Save printable guide</button>
    <div role="status" id="copied"></div>`
  let html=''
  function paint(){
    html=guestGuide(days,$('occasionTitle').value.trim(),$('guestNote').value.trim(),$('showDates')?.checked?data.start:'',$('showEvent')?.checked)
    $('guestPreview').innerHTML=html
    $('copied').textContent=''
  }
  $('guideForm').oninput=paint
  $('guideForm').onsubmit=e=>e.preventDefault()
  paint()
  $('guideFile').onclick=()=>downloadPlan('Fit-Raho-guests.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fit Raho · Guest guide</title><style>'+inviteCSS+'</style><body>'+html+'</body></html>','text/html')
  const status=$('copied')
  $('shareText').onclick=async()=>{
    const message=Array.from($('guestPreview').querySelectorAll('small,h1,h2,p,footer'),e=>e.textContent).join('\n')
    try{await navigator.clipboard.writeText(message);status.textContent='Copied. Paste it into your invitation.'}
    catch{
      status.innerHTML='<label>Copy this text<textarea readonly rows="6"></textarea></label>'
      status.querySelector('textarea').value=message
      status.querySelector('textarea').select()
    }
  }
}

if(typeof module!=='undefined')module.exports={packingList,dateShift,calendarFile,guestGuide}
