const journeyShift=typeof module==='undefined'?dateShift:require('./trip').dateShift
const journeyGoals=['Keep it simple','Explore colour','Look polished']
const journeyPrompts=[
  'Choose an outfit you feel at home in.',
  'Pick a piece you often overlook.',
  'Build an outfit around comfortable shoes.',
  'Swap one piece and compare the two looks.',
  'Try a familiar colour in a new pairing.',
  'Set out tomorrow’s clothes tonight.',
  'Record what felt easiest this week.',
  'Wear a favourite piece a second way.',
  'Plan a look for a change in weather.',
  'Compare two different fabric textures.',
  'Give a rarely worn piece another chance.',
  'Try one outfit for two occasions.',
  'Build a look without buying anything.',
  'Save the combination you would repeat.',
  'Revisit your first outfit and change one detail.',
  'Plan a day around your most practical layer.',
  'Use a colour from your favourite shoes.',
  'Balance a relaxed piece with a fitted one.',
  'Restyle an outfit you almost liked.',
  'Find two looks that share a bottom or shoes.',
  'Write down a style rule worth keeping.',
  'Pack two outfits using as few pieces as possible.',
  'Adapt a weekday outfit for the weekend.',
  'Choose a look that reflects your traditions.',
  'Compare two outfits in the studio.',
  'Try your least worn colour in a small detail.',
  'Recreate your favourite look from memory.',
  'Identify a piece that works in several outfits.',
  'Plan a signature look for tomorrow.',
  'Compare your first and latest journal entries.'
]
const focusTips=[
  ['Keep one focal point.','Use at most two colours.','Repeat a familiar shape.','Remove one optional detail.'],
  ['Try a lighter shade.','Repeat one colour.','Mix light and dark.','Try one accent colour.'],
  ['Check the fit when seated.','Check the hem and cuffs.','Match the level of formality.','Check shoes and finishing details.']
]
function journeyReport(j,today,worn,items){
  const dates=Array.from({length:30},(_,i)=>journeyShift(j.start,i))
  const elapsed=dates.filter(d=>d<=today).length
  const rows=dates.map((date,i)=>({date,i,open:i<elapsed,done:i<elapsed&&!!j.done[date]}))
  const done=rows.filter(r=>r.done).length
  const owned=new Set(items.filter(x=>x.id>=9).map(x=>x.id))
  const history=worn.filter(w=>w.date>=j.start&&w.date<=today&&w.date<=dates[29]&&
    w.parts.length&&w.parts.every(x=>owned.has(x.id)))
  const distinct=list=>new Set(list.map(w=>w.key)).size
  const uses=new Map()
  for(const w of history)for(const x of w.parts){
    if(!uses.has(x.id))uses.set(x.id,new Set())
    uses.get(x.id).add(w.key)
  }
  const remixed=[...uses.values()].filter(set=>set.size>1).length
  const weeks=[]
  for(let i=0;i<elapsed;i+=7){
    const week=rows.slice(i,Math.min(i+7,elapsed))
    weeks.push({from:i+1,to:i+week.length,done:week.filter(r=>r.done).length,
      looks:distinct(history.filter(w=>w.date>=week[0].date&&w.date<=week.at(-1).date))})
  }
  const entries=rows.filter(r=>r.open&&j.journal[r.date]).map(r=>({...r,...j.journal[r.date]}))
  const awards=[[done>=1,'First step'],[done>=7,'Seven missions'],[remixed>0,'Outfit remixer'],
    [entries.length>=2,'Style storyteller'],[done===30,'All 30 missions']].filter(a=>a[0]).map(a=>a[1])
  return {rows,weeks,done,elapsed,ended:today>dates[29],entries,awards,looks:distinct(history),used:uses.size,total:owned.size,remixed}
}
function journeyCard(canvas,report,tr){
  // Explicit numeric allowlist. Journal, dates, wardrobe images and identity stay off the card.
  const ctx=canvas.getContext('2d')
  const gradient=ctx.createLinearGradient(0,0,1080,1350)
  gradient.addColorStop(0,'#411c32')
  gradient.addColorStop(1,'#8e3946')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,1080,1350)
  ctx.textAlign='center'
  ctx.fillStyle='#ffebd7'
  ctx.font='italic bold 64px Georgia, serif'
  ctx.fillText('Fit Raho',540,140)
  ctx.font='48px Georgia, serif'
  ctx.fillText(tr('30-day style journey'),540,238,925)
  for(let i=0;i<30;i++){
    const a=i*Math.PI/15-Math.PI/2
    ctx.strokeStyle=i<report.done?'#ffda9d':'#ffffff30'
    ctx.lineWidth=21
    ctx.beginPath()
    ctx.arc(540,620,273,a+.02,a+Math.PI/15-.02)
    ctx.stroke()
  }
  ctx.fillStyle='#fff8ef'
  ctx.font='148px Georgia, serif'
  ctx.fillText(report.done+' / 30',540,636,446)
  ctx.font='36px Arial, sans-serif'
  ctx.fillText(tr('Missions completed'),540,720,406)
  ctx.fillStyle='#ffda9d'
  ctx.fillRect(83,1010,914,2)
  for(const [x,value,title] of [[285,report.looks,'Distinct outfits'],[795,report.remixed,'Pieces remixed']]){
    ctx.font='90px Georgia, serif'
    ctx.fillText(String(value),x,1155)
    ctx.font='35px Arial, sans-serif'
    ctx.fillText(tr(title),x,1232,456)
  }
}
if(typeof module!=='undefined')module.exports={journeyReport,journeyCard,journeyPrompts}

function journeyButton(){
  const j=data.journey
  const count=j?Object.keys(j.done).length:0
  return '<button id="journey"><span aria-hidden="true" class="journeyMark" style="--turn:'+count*12+'deg">✧</span><span>30-day style journey<span class="sub">'+(j?count+' / 30 · Missions completed':'Find your signature look')+'</span></span>→</button>'
}
function openJourney(tab='mission',index){
  const j=data.journey,today=careDate()
  const refresh=()=>{$('journey').outerHTML=journeyButton()}
  function save(){
    const stored=persist()
    refresh()
    return stored
  }
  if(!j){
    const goal=journeyGoals.includes(data.profile?.goal)?data.profile.goal:journeyGoals[0]
    modal('30-day style journey','<section class="journeyBody"><div class="journeyHero"><small>Fit Raho</small><h3>Find your signature look</h3><p>One mission a day. Revisit missed days at any time.</p></div>'+
      '<h3>Style goal</h3><div class="journeyGoals">'+journeyGoals.map((g,i)=>'<label><input type="radio" name="path" value="'+i+'" '+(g===goal?'checked':'')+'>'+g+'</label>').join('')+'</div>'+
      '<p>Save private reflections and compare your first and latest looks.</p><span class="sub">Only in this browser · No account</span><button class="primary" id="startJourney">Start today</button></section>')
    $('startJourney').onclick=()=>{
      data.journey={start:careDate(),goal:+$('inside').querySelector('[name=path]:checked').value,done:{},journal:{}}
      save()
      openJourney()
    }
    return
  }
  const r=journeyReport(j,today,data.worn,items)
  const day=r.rows[Math.min(index??29,r.elapsed-1)]
  modal('30-day style journey','<div class="tripTabs">'+[['mission','Missions'],['journal','Journal'],['report','Progress']].map(([key,name])=>'<button data-journey="'+key+'" aria-pressed="'+(tab===key)+'">'+name+'</button>').join('')+'</div><section id="journeyBody" class="journeyBody"></section><div id="journeyStatus" role="status"></div>')
  const body=$('journeyBody')
  for(const b of $('inside').querySelectorAll('[data-journey]'))b.onclick=()=>openJourney(b.dataset.journey,day?.i)
  const status=text=>{$('journeyStatus').textContent=text}
  const hero='<div class="journeyHero"><small>'+journeyGoals[j.goal]+'</small><h3>'+r.done+' / 30 · Missions completed</h3><progress value="'+r.done+'" max="30" aria-label="Missions completed"></progress><p>'+j.start+' — '+r.rows[29].date+'</p></div>'
  if(!day){body.innerHTML=hero;return}
  const {date,i}=day
  const selectDate=()=>'<label class="journeyDate">Day<select id="journeyDate">'+r.rows.filter(t=>t.open).map(t=>'<option value="'+t.i+'" '+(t.i===i?'selected':'')+'>'+(t.i+1)+' · '+t.date+(j.journal[t.date]?' ✧':'')+'</option>').join('')+'</select></label>'
  const entryLook=entry=>(entry?.ids||[]).map(id=>items.find(x=>x.id===id)).filter(Boolean)
  const showLook=look=>look.length?'<div class="row">'+look.map(pic).join('')+'</div><span class="sub">'+look.map(itemLabel).join(' · ')+'</span>':''
  if(tab==='mission'){
    const available=items.filter(x=>x.id>=9&&eligiblePiece(x,current(),data.profile))
    const candidates=available.filter(x=>data.profile?.love?.includes(x.color))
    const pool=candidates.length?candidates:available
    const pick=pool.length?pool[i%pool.length]:null
    body.innerHTML=hero+(r.ended?'<p>All 30 days are open. Revisit a mission or view your progress.</p>':'')+'<div class="journeyDays">'+r.rows.map(t=>'<button data-mission="'+t.i+'" aria-label="Day '+(t.i+1)+'" aria-pressed="'+t.done+'" '+(t.i===i?'aria-current="date"':'')+(t.open?'':' disabled')+'>'+(t.i+1)+(t.done?' ✓':'')+'</button>').join('')+'</div>'+
      '<div class="journeyTask"><small>Day '+(i+1)+' · '+date+'</small><h3>'+journeyPrompts[i]+'</h3><p>'+focusTips[j.goal][Math.floor(i/7)%4]+'</p>'+
      (pick?'<div class="row">'+pic(pick)+'<span>Try this piece<br>'+itemLabel(pick)+'</span></div>':'')+
      '<button class="primary" id="journeyCheck" aria-pressed="'+day.done+'">'+(day.done?'Undo completion':'Complete mission')+'</button>'+
      '<div class="line"><button id="journalNow" class="text">Journal →</button><button id="studio" class="text">Visual Style Studio</button></div></div>'
    for(const b of body.querySelectorAll('[data-mission]'))b.onclick=()=>{openJourney(tab,+b.dataset.mission);$('inside').querySelector('[aria-current=date]').focus()}
    $('journeyCheck').onclick=()=>{
      if(date>careDate())return openJourney()
      if(j.done[date])delete j.done[date]
      else j.done[date]=true
      save()
      openJourney(tab,i)
      $('journeyCheck').focus()
    }
    $('journalNow').onclick=()=>openJourney('journal',i)
  }else if(tab==='journal'){
    const entry=j.journal[date]
    const compare=r.entries.length>1?[r.entries[0],r.entries.at(-1)]:r.entries
    const look=result.looks[data.index]||[]
    let attached=entryLook(entry)
    body.innerHTML=selectDate()+'<p>'+journeyPrompts[i]+'</p><label class="journeyNote">What worked? What would you change?<textarea dir="auto" id="reflection" maxlength="700" rows="4" translate="no">'+esc(entry?.text||'')+'</textarea></label>'+
      '<div id="attachedLook"></div><div class="line"><button class="text" id="attachLook" '+(!look.length?'disabled':'')+'>Attach current look</button><button class="text" id="detachLook">Remove look</button></div>'+
      '<button class="primary" id="saveReflection">Save entry</button>'+
      (entry?'<button class="text" id="deleteReflection">Delete entry</button>':'')+
      '<p class="sub">Anyone using this browser profile can read your journal. Shared cards exclude notes and photos.</p>'+
      '<div class="journalPair">'+compare.map((t,k)=>'<article><b>'+(k?'Latest':'First')+'</b><small>Day '+(t.i+1)+'</small>'+showLook(entryLook(t))+'<p translate="no" dir="auto">'+esc(t.text)+'</p></article>').join('')+'</div>'
    const preview=()=>{$('attachedLook').innerHTML=showLook(attached);$('detachLook').hidden=!attached.length}
    preview()
    $('attachLook').onclick=()=>{attached=look;preview()}
    $('detachLook').onclick=()=>{attached=[];preview()}
    $('journeyDate').onchange=e=>openJourney(tab,+e.target.value)
    $('saveReflection').onclick=()=>{
      const text=$('reflection').value.trim()
      if(!text&&!attached.length)return status('Add a note or a look.')
      j.journal[date]={text,ids:attached.map(x=>x.id)}
      const stored=save()
      openJourney(tab,i)
      status(stored?'Entry saved':'Storage unavailable. Changes are temporary.')
    }
    if(entry)$('deleteReflection').onclick=()=>{
      delete j.journal[date]
      save()
      openJourney(tab,i)
    }
  }else{
    body.innerHTML=hero+'<h3>Wardrobe versatility</h3><div class="journeyStats">'+[[r.looks,'Distinct outfits'],[r.used+' / '+r.total,'Pieces worn'],[r.remixed,'Pieces remixed']].map(([n,title])=>'<span><b>'+n+'</b>'+title+'</span>').join('')+'</div>'+
      '<p class="sub">Based on the last 30 wear logs within this journey. Only outfits entirely from your own wardrobe count. Remixed pieces appear in two or more outfits.</p>'+
      '<h3>Weekly reports</h3>'+r.weeks.map(w=>'<div class="journeyWeek"><b>Day '+w.from+'–'+w.to+'</b><span>'+w.done+' / '+(w.to-w.from+1)+' · Missions</span><span>'+w.looks+' · Distinct outfits</span></div>').join('')+
      '<h3>Achievements</h3><div class="journeyAwards">'+r.awards.map(a=>'<span>'+a+'</span>').join('')+'</div>'+
      (!r.awards.length?'<p>Complete a mission to earn your first badge.</p>':'')+
      '<button class="outline" id="journeyPreview">Preview progress card</button><div id="progressCard"></div>'+
      '<button class="text" id="endJourney">Delete journey</button>'
    $('journeyPreview').onclick=()=>{
      $('progressCard').innerHTML='<canvas width="1080" height="1350" id="journeyArt"></canvas><button class="primary" id="downloadJourney">Download PNG</button><button class="outline" id="shareJourney" hidden>Share card</button>'
      journeyCard($('journeyArt'),r,displayPrefs.translate)
      $('downloadJourney').onclick=()=>exportCard($('journeyArt'),'Fit-Raho-progress.png',false,status)
      $('shareJourney').hidden=!(navigator.share&&navigator.canShare)
      $('shareJourney').onclick=()=>exportCard($('journeyArt'),'Fit-Raho-progress.png',true,status)
      $('journeyArt').scrollIntoView?.({block:'nearest'})
    }
    $('endJourney').onclick=()=>{
      modal('Delete journey?','<p>This removes missions and journal entries. Your wardrobe and wear history stay.</p><button id="confirmJourney" class="primary">Delete journey</button><button class="text" id="cancelJourney">Cancel</button>')
      $('cancelJourney').onclick=()=>openJourney('report',i)
      $('confirmJourney').onclick=()=>{delete data.journey;save();openJourney()}
    }
  }
}
