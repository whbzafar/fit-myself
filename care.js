// Local calendar days keep check-ins independent of UTC offsets and DST.
const careNames=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const careShift=typeof module!=='undefined'?require('./trip').dateShift:dateShift
function careDate(now=new Date()){
  return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
}
function newCare(){
  return {versions:{},checks:{},times:{Morning:'08:00',Evening:'21:00'},serial:0}
}
function careSchedule(c,date){
  const last=Object.keys(c.versions).filter(k=>k<=date).sort().pop()
  return c.versions[last]||[]
}
function careDay(c,date){
  const weekday=new Date(date+'T12:00:00Z').getUTCDay()
  const rows=careSchedule(c,date).filter(h=>!h.paused&&h.week.includes(weekday))
  const done=rows.filter(h=>c.checks[date]?.includes(h.id)).length
  return {date,rows,done,total:rows.length}
}
function careUpdate(c,date,rows){
  // Version schedules so a new habit never creates missed check-ins retroactively.
  c.versions[date]=rows
  const due=careDay(c,date).rows
  c.checks[date]=(c.checks[date]||[]).filter(id=>due.some(h=>h.id===id))
}
function careTick(c,date,id,checked){
  if(!careDay(c,date).rows.some(h=>h.id===id))return
  const list=new Set(c.checks[date]||[])
  if(checked)list.add(id)
  else list.delete(id)
  c.checks[date]=[...list]
}
function careStats(c,today,n){
  const dates=Array.from({length:n},(_,i)=>careDay(c,careShift(today,i+1-n)))
  const sum=k=>dates.reduce((a,d)=>a+d[k],0)
  const total=sum('total'),done=sum('done')
  return {dates,done,total,percent:total?Math.round(100*done/total):null,
    full:dates.filter(d=>d.total&&d.done===d.total).length,active:dates.filter(d=>d.total).length}
}
function careCalendar(c,now=new Date()){
  const start=careDate(now)
  const stamp=now.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Fit Raho//Daily routines//EN','CALSCALE:GREGORIAN']
  for(let i=0;i<7;i++){
    const date=careShift(start,i),{rows}=careDay(c,date)
    for(const period of ['Morning','Evening']){
      const time=c.times[period]
      if(!rows.some(h=>h.period===period&&!c.checks[date]?.includes(h.id)))continue
      if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||new Date(date+'T'+time)<=now)continue
      const title='Fit Raho · '+period+' routine'
      lines.push('BEGIN:VEVENT','UID:'+date+'-'+period+'@fitraho.local','DTSTAMP:'+stamp,
        'DTSTART:'+date.replaceAll('-','')+'T'+time.replace(':','')+'00','DURATION:PT10M',
        'SUMMARY:'+title,'TRANSP:TRANSPARENT','BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY',
        'DESCRIPTION:'+title,'END:VALARM','END:VEVENT')
    }
  }
  return lines.includes('BEGIN:VEVENT')?[...lines,'END:VCALENDAR',''].join('\r\n'):''
}
if(typeof module!=='undefined')module.exports={careDate,newCare,careSchedule,careDay,careUpdate,careTick,careStats,careCalendar}

function careButton(){
  const {done,total}=careDay(data.care||newCare(),careDate())
  return `<button id="care" data-today="${careDate()}"><span class="careRing" style="--fill:${total?360*done/total:0}deg" aria-hidden="true"></span>Daily routine<span class="sub">${total?done+' / '+total+' today':'Morning & evening'}</span>→</button>`
}
function openCare(tab='today',selected=careDate()){
  const c=data.care ||= newCare()
  const today=careDate()
  const schedule=()=>careSchedule(c,careDate())
  const list=()=>schedule().map(h=>({...h}))
  modal('Daily routine',`<div class="tripTabs">${[['today','Check in'],['edit','Habits'],['progress','Progress']].map(([id,text])=>`<button data-caretab="${id}" aria-pressed="${tab===id}">${text}</button>`).join('')}</div>
    <section id="careBody"></section><div id="careStatus" role="status"></div>`)
  const body=$('careBody')
  for(const b of $('inside').querySelectorAll('[data-caretab]'))b.onclick=()=>openCare(b.dataset.caretab)
  function save(){
    persist()
    updateBrief()
    $('care').outerHTML=careButton()
    if($('privacy').textContent.includes('temporary'))$('careStatus').textContent='Storage unavailable. Changes are temporary.'
  }
  function update(rows){
    careUpdate(c,careDate(),rows)
    save()
    manage()
  }
  function checkIn(){
    const d=careDay(c,selected)
    const label=selected===today?'Today':selected
    const ratio=d.total?Math.round(100*d.done/d.total):0
    const slots=['Morning','Evening'].map(period=>{
      const tasks=d.rows.filter(h=>h.period===period)
      return `<div class="line"><h3>${period}</h3><span class="sub">${c.times[period]}</span></div>`+
        (tasks.map(h=>`<label class="careTask"><input type="checkbox" data-habit="${h.id}" ${c.checks[selected]?.includes(h.id)?'checked':''}><bdi translate="no">${esc(h.name)}</bdi></label>`).join('')||'<span class="sub">Nothing scheduled</span>')
    })
    const idx=days.findIndex((d,i)=>d.groom?.schedule&&data.start&&dateShift(data.start,i)===selected)
    const grooming=idx>=0?selectedGroom(days[idx]):null
    const reminder=grooming?`<button id="careGroom">✧ ${esc(grooming.name)} · ${grooming.minutes} min <span>View prep →</span></button>`:''
    body.innerHTML=`<div class="careHero"><div><small>${label}</small><strong role="status">${d.total?(ratio===100?'All done':d.done+' of '+d.total+' complete'):'A fresh start'}</strong></div>
      <span class="careRing" style="--fill:${ratio*3.6}deg">${ratio}%</span></div>
      ${reminder}
      ${d.total?slots.join(''):'<p>No habits scheduled for this date.</p>'}
      ${selected!==today?'<button class="outline" id="backToday">Back to today</button>':''}
      <button class="primary" id="careManage">${schedule().length?'Manage habits & reminders':'Create my routine'}</button>
      <span class="sub">Saved in this browser. Only you choose the steps in your routine.</span>`
    for(const b of body.querySelectorAll('[data-habit]'))b.onchange=()=>{
      const id=b.dataset.habit
      careTick(c,selected,+id,b.checked)
      save()
      checkIn()
      body.querySelector('[data-habit="'+id+'"]').focus({preventScroll:true})
    }
    $('careManage').onclick=()=>openCare('edit')
    if($('backToday'))$('backToday').onclick=()=>openCare()
    if($('careGroom'))$('careGroom').onclick=()=>showTrip('prep')
  }
  function progress(){
    const week=careStats(c,today,7),month=careStats(c,today,30)
    body.innerHTML=`<div class="careHero"><div><small>Last 7 days</small><strong>${week.done} of ${week.total} steps</strong></div><b>${week.percent===null?'—':week.percent+'%'}</b></div>
      <div class="careWeek">${week.dates.map(d=>`<button data-log="${d.date}" aria-label="${d.date}, ${d.done} of ${d.total}"><span>${careNames[new Date(d.date+'T12:00:00Z').getUTCDay()]}</span><i style="--amount:${d.total?100*d.done/d.total:0}%"></i>${d.total?d.done+'/'+d.total:'—'}</button>`).join('')}</div>
      <p class="sub">Select a day to review or correct a check-in. A dash means nothing was scheduled.</p>
      <h3>Last 30 days</h3><p>${month.active?month.full+' of '+month.active+' scheduled days completed in full. '+month.done+' of '+month.total+' steps checked off.':'No scheduled days yet.'}</p>
      <button id="clearCare" class="text">Delete routine and history</button>`
    for(const b of body.querySelectorAll('[data-log]'))b.onclick=()=>openCare('today',b.dataset.log)
    $('clearCare').onclick=()=>{
      modal('Delete daily routine?', '<p>This removes your habits, times and check-ins from this browser. Your grooming plans and outfits stay. Imported calendars are separate.</p><button class="primary" id="removeCare">Delete routine</button><button class="text" id="keepCare">Cancel</button>')
      $('keepCare').onclick=()=>openCare('progress')
      $('removeCare').onclick=()=>{delete data.care;$('modal').close();render();note('Daily routine removed')}
    }
  }

  function manage(){
    body.innerHTML=`<div class="line"><h3>Your habits</h3><button class="outline" id="newHabit">+ Add habit</button></div>
      ${schedule().map(h=>`<div class="careEntry"><span>${esc(h.name)}<span class="sub">${h.period} · ${h.paused?'Paused':h.week.length===7?'Every day':h.week.map(n=>careNames[n]).join(', ')}</span></span>
      <button class="text" data-pause="${h.id}">${h.paused?'Resume':'Pause'}</button><button class="text" data-editcare="${h.id}">Edit</button></div>`).join('')}
      ${!schedule().length?`<p>Add your own steps or start with four editable habits.</p><div class="recap">Morning · Usual skincare, style hair<br>Evening · Set out tomorrow’s clothes, evening skincare</div><button id="starter" class="primary">Use these four habits</button>`:''}
      <p class="sub">Changes apply from today. Earlier check-ins stay in Progress.</p>
      <details id="careTimes"><summary>Calendar reminders</summary>
      <p class="sub">Choose local times. Export upcoming routines for today and the next six days. Import the file into your calendar to receive alerts. Only general titles are included.</p>
      <form id="careClock"><div class="grid">${['Morning','Evening'].map(p=>`<label>${p}<input required type="time" name="${p}" value="${c.times[p]}"></label>`).join('')}</div>
      <button class="outline">Save times</button></form>
      <button class="primary" id="careExport">Download reminders (.ics)</button>
      <span class="sub">Calendar alerts depend on your calendar settings. Update imported events separately after changing your schedule.</span></details>
      <button id="careDone" class="primary">Check in today</button>`
    $('newHabit').onclick=()=>edit()
    $('careDone').onclick=()=>openCare()
    if($('starter'))$('starter').onclick=()=>update(['Usual skincare','Style hair','Set out tomorrow’s clothes','Evening skincare'].map((name,i)=>({id:++c.serial,name,period:i<2?'Morning':'Evening',week:[0,1,2,3,4,5,6]})))
    for(const b of body.querySelectorAll('[data-pause]'))b.onclick=()=>{
      const rows=list(),h=rows.find(x=>x.id===+b.dataset.pause)
      h.paused=!h.paused
      update(rows)
    }
    for(const b of body.querySelectorAll('[data-editcare]'))b.onclick=()=>edit(schedule().find(h=>h.id===+b.dataset.editcare))
    const clock=$('careClock')
    function saveTimes(){
      if(!clock.reportValidity())return false
      c.times=Object.fromEntries(new FormData(clock))
      $('careStatus').textContent='Reminder times saved.'
      save()
      return true
    }
    clock.onsubmit=e=>{e.preventDefault();saveTimes()}
    $('careExport').onclick=()=>{
      if(!saveTimes())return
      const file=careCalendar(c)
      if(!file){$('careStatus').textContent='No upcoming routines this week. Add or resume a habit first.';return}
      downloadPlan('Fit-Raho-routines.ics',file,'text/calendar')
    }
  }
  function edit(h){
    const draft=h||{name:'',week:[0,1,2,3,4,5,6],period:'Morning'}
    body.innerHTML=`<form id="careForm"><label>Habit name<input name="habit" required maxlength="70" placeholder="e.g. Prepare my grooming kit" value="${esc(draft.name)}"></label>
      <label>Time of day<select name="period">${['Morning','Evening'].map(p=>'<option '+(p===draft.period?'selected':'')+'>'+p+'</option>').join('')}</select></label>
      <fieldset><legend>Repeat on</legend><div class="careDays">${careNames.map((n,i)=>`<label><input type="checkbox" name="week" value="${i}" ${draft.week.includes(i)?'checked':''}>${n}</label>`).join('')}</div></fieldset>
      <button class="primary">Save habit</button></form>
      <div class="line"><button id="careCancel" class="text">Cancel</button>${h?'<button id="dropHabit" class="text">Remove from today onward</button>':''}</div>`
    $('careStatus').textContent=''
    $('careCancel').onclick=()=>{manage();$('careStatus').textContent=''}
    if(h)$('dropHabit').onclick=()=>update(list().filter(x=>x.id!==h.id))
    $('careForm').onsubmit=e=>{
      e.preventDefault()
      const fields=new FormData(e.target),name=fields.get('habit').trim(),week=fields.getAll('week').map(Number)
      if(!name||!week.length){$('careStatus').textContent='Add a name and select at least one day.';return}
      const rows=list(),row=h?rows.find(r=>r.id===h.id):{id:++c.serial}
      Object.assign(row,{name,period:fields.get('period'),week})
      if(!h)rows.push(row)
      $('careStatus').textContent='Habit saved.'
      update(rows)
    }
    $('careForm').elements.habit.focus()
  }
  if(tab==='progress')progress()
  else if(tab==='edit')manage()
  else checkIn()
}
// Reschedule by local date rather than a fixed 24 hours on DST transitions.
let careMidnight
function queueCareRefresh(){
  clearTimeout(careMidnight)
  if(document.hidden)return
  const now=new Date()
  const next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)
  careMidnight=setTimeout(refreshCareDate,next-now+100)
}
function refreshCareDate(){
  queueCareRefresh()
  const now=careDate()
  if($('care')?.dataset.today===now)return
  if($('care'))$('care').outerHTML=careButton()
  drawIntro(current())
  if($('modal').open&&$('briefBody'))openBrief()
  if($('dailyPick'))$('dailyPick').outerHTML=dailyPick(current(),result.looks[data.index])
  if($('wear'))$('wear').parentElement.outerHTML=dnaActions(result.looks[data.index])
  if($('modal').open&&$('journeyBody')&&!$('reflection'))openJourney()
  if($('modal').open&&$('careBody')&&!$('careForm')&&!$('careClock'))openCare()
  else if($('modal').open&&$('careStatus'))$('careStatus').textContent='A new day has started. Changes will apply to today.'
}
