// Calendar dates are independent of the planner's selected tab.
function briefingGreeting(){
  const hour=new Date().getHours()
  return hour<12?'Good morning':hour<18?'Good afternoon':'Good evening'
}
function updateBrief(){
  const c=careDay(data.care||newCare(),careDate())
  $('brief').innerHTML=`<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="7"/><path d="M16 2v4m0 20v4M2 16h4m20 0h4M6 6l3 3m14 14 3 3M6 26l3-3M23 9l3-3"/></svg>
    <strong>${briefingGreeting()}</strong>${c.total?'<span dir="ltr">'+c.done+' / '+c.total+' ✓</span>':''}
    <span>Daily briefing</span><b aria-hidden="true">→</b>`
  $('brief').onclick=openBrief
}
function openBrief(){
  const today=careDate(),start=data.start||today
  const dates=days.map((_,i)=>dateShift(start,i))
  const dateLabel=new Date(today+"T12:00").toLocaleDateString(document.documentElement.lang,{weekday:"long",day:"numeric",month:"long"})
  const index=dates.indexOf(today),day=days[index],groom=day&&selectedGroom(day)
  const c=data.care||newCare(),routine=careDay(c,today)
  const j=data.journey&&journeyReport(data.journey,today,data.worn,items)
  const used=new Set(data.worn.filter(w=>w.date<=today&&w.date>=dateShift(today,-29)).flatMap(w=>w.parts.map(x=>x.id)))
  const own=items.filter(x=>x.id>=9)
  const due=[...prepTasks(days),...(data.tasks||[]).filter(t=>t.offset<days.length)]
    .filter(t=>dateShift(start,t.offset)===today&&!data.finished?.includes(prepKey(t)))
  const look=i=>result.looks[i]?.map(itemLabel).join(' · ')||'Review your plan'
  const event=i=>esc(days[i].special||days[i].event)
  const forecast=briefWeather
  const fresh=forecast?.date===today&&Date.now()-forecast.time<3600000
  modal('Daily briefing',`<div id="briefBody">
    <section class="briefHero"><small translate="no">${esc(dateLabel)}</small>
      <h3>${day?event(index):'No outfit planned for today'}</h3>
      ${day?`<div class="briefPics">${result.looks[index]?.map(pic).join('')||''}</div><div>${look(index)}
        </div><div class="briefActions"><button id="briefToday" class="outline">Today’s look</button>`:''}
      <button class="text" id="briefWeather">Weather &amp; outfits</button>${day?'</div>':''}
      ${fresh?`<div><span>Last forecast</span> · <span>${forecast.period}</span> · ${forecast.temp} · <span>${forecast.weather}</span>
        <a class="sub" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo ↗</a></div>`:day?.weather?'<div><span>My plan</span> · <span>'+esc(day.weather)+'</span></div>':''}
    </section>
    <section><div class="line"><h3>Daily routine</h3><strong id="briefCount" aria-live="polite"></strong></div>
    ${['Morning','Evening'].map(period=>routine.rows.filter(h=>h.period===period).map(h=>
      `<label class="careTask"><input type="checkbox" data-stepcheck="${Number(h.id)}" ${c.checks[today]?.includes(h.id)?'checked':''}><bdi translate="no">${esc(h.name)}</bdi><small>${period}</small></label>`).join('')).join('')}
    <button id="briefCare" class="text">Habits</button>
    ${day?'<button class="text" id="briefGroom">Hair &amp; grooming</button>':''}
    ${groom?'<div>'+esc(groom.name)+' · '+groom.minutes+' min</div>':''}</section>
    <section><h3>Prepare</h3>
      ${due.length?'<ul>'+due.map(t=>'<li>'+esc(t.label)+'</li>').join('')+'</ul>':''}
      ${dates.map((date,i)=>date>today?`<button class="briefNext" data-planindex="${i}"><strong>${date===dateShift(today,1)?'Tomorrow':date}</strong> · <span>${event(i)}</span><span class="sub">${look(i)}</span></button>`:'').join('')}
      <button class="text" id="briefPrep">My plan</button>
    </section>
    <section><h3>Progress</h3>
      <button class="briefNext" id="briefCloset"><span>Pieces worn in 30 days</span> · ${own.filter(x=>used.has(x.id)).length} / ${own.length}</button>
      <button class="briefNext" id="briefJourney"><span>30-day style journey</span> · ${j?j.done+' / 30':'→'}</button>
    </section><div role="status" id="briefStatus"></div></div>`)
  const count=()=>{
    const {done,total}=careDay(c,today)
    $('briefCount').textContent=total?done+' / '+total:''
  }
  count()
  for(const box of $('briefBody').querySelectorAll('[data-stepcheck]'))box.onchange=()=>{
    if(today!==careDate())return openBrief()
    careTick(c,today,+box.dataset.stepcheck,box.checked)
    if(!persist())$('briefStatus').textContent='Storage unavailable. Changes are temporary.'
    $('care').outerHTML=careButton()
    count()
    updateBrief()
  }
  function select(i,grooming=false){
    data.index=i
    render()
    if(grooming)return openGroom()
    $('modal').close()
    $('preview').focus()
  }
  if(day){
    $('briefToday').onclick=()=>select(index)
    $('briefGroom').onclick=()=>select(index,true)
  }
  for(const b of $('briefBody').querySelectorAll('[data-planindex]'))b.onclick=()=>select(+b.dataset.planindex)
  $('briefCare').onclick=()=>openCare('edit')
  $('briefWeather').onclick=openForecast
  $('briefPrep').onclick=()=>showTrip('prep')
  $('briefCloset').onclick=()=>openInsights('closet')
  $('briefJourney').onclick=()=>openJourney()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateBrief()})
