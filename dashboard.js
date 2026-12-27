// Display settings stay separate from wardrobe data. System mode follows live changes.
const dashboardPrefs=(()=>{
  const read=k=>{try{return localStorage.getItem('raho.'+k)}catch{return null}}
  const write=(k,v)=>{try{localStorage.setItem('raho.'+k,v)}catch{}}
  const theme=document.getElementById('theme')
  const settings=document.getElementById('settings')
  const system=window.matchMedia?.('(prefers-color-scheme: dark)')
  theme.value=['dark','light'].includes(read('theme'))?read('theme'):'auto'
  function apply(){
    document.documentElement.dataset.theme=theme.value==='auto'?(system?.matches?'dark':'light'):theme.value
  }
  apply()
  system?.addEventListener?.('change',apply)
  theme.onchange=()=>{write('theme',theme.value);apply()}
  document.addEventListener('click',e=>{if(!settings.contains(e.target))settings.open=false})
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&settings.open){
      settings.open=false
      settings.querySelector('summary').focus()
    }
  })
  settings.addEventListener('focusout',e=>{if(e.relatedTarget&&!settings.contains(e.relatedTarget))settings.open=false})
  const links=document.querySelectorAll('#dock a,.topLink')
  function mark(hash){
    for(const other of links){
      if(other.hash===hash)other.setAttribute('aria-current','location')
      else other.removeAttribute('aria-current')
    }
  }
  let pending=false
  window.addEventListener('scroll',()=>{
    if(pending)return
    pending=true
    requestAnimationFrame(()=>{
      pending=false
      const tools=document.getElementById('tools').getBoundingClientRect()
      const planner=document.getElementById('editor').getBoundingClientRect()
      mark(tools.top<innerHeight*.5?'#tools':planner.top<innerHeight*.4&&innerWidth<=760?'#editor':'#planner')
    })
  },{passive:true})
  for(const link of links)link.onclick=()=>{
    const target=document.querySelector(link.hash)
    target.focus({preventScroll:true})
    mark(link.hash)
  }
  let guided=read('guide')==='done'
  return {get guided(){return guided},finish(){guided=true;write('guide','done')}}
})()

function drawIntro(day){
  updateBrief()
  const planned=dateShift(data.start||careDate(),data.index)
  const date=new Intl.DateTimeFormat(document.documentElement.lang,{weekday:'long',month:'long',day:'numeric',year:data.start?'numeric':undefined,timeZone:'UTC'}).format(new Date(planned+'T12:00:00Z'))
  const owned=items.filter(x=>x.id>=9).length
  const showGuide=!dashboardPrefs.guided&&(!data.profile||!owned)
  $('intro').innerHTML='<div><small translate="no">'+esc(date)+'</small><h1>'+(planned===careDate()?'Today’s look':'Day '+(data.index+1))+'</h1></div>'+
    '<div class="introAside"><span>'+esc(day.special||day.event)+(day.weather?' · '+esc(day.weather):'')+'</span>'+
    (showGuide?'<button id="guide">Setup guide →</button>':'<button id="quickPlan">'+icon('edit')+'My plan</button>')+'</div>'
}
function recommendation(day,look){
  if(!look)return ''
  return '<section class="dailyNote">'+insightLink(look,day)+dailyPick(day,look)+'</section>'
}

// Highlight an eligible owned alternative without changing a planned outfit.
function dailyPick(day,look){
  if(!look||day.lock)return ''
  const choices=look.flatMap((_,slot)=>replacements(items,result.looks,data.index,slot,day,data.profile).filter(x=>x.id>=9))
  const avoid=new Set((memoryNotes()||[]).filter(r=>r.event===day.event&&r.vote<0).map(r=>r.id))
  const rejected=new Set(data.ratings.filter(r=>r.vote<0).map(r=>r.key))
  const suitable=choices.filter(x=>!avoid.has(x.id)&&!rejected.has(ratingKey(look.map(y=>y.kind===x.kind?x:y),day)))
  if(!suitable.length)return ''
  const recent=new Map()
  for(const w of data.worn)for(const x of w.parts)if(!recent.has(x.id))recent.set(x.id,w.date)
  const favourite=x=>Number(data.profile?.love?.includes(x.color)||!!data.profile?.style&&data.profile.style===x.style)
  suitable.sort((a,b)=>(recent.get(a.id)||'').localeCompare(recent.get(b.id)||'')||favourite(b)-favourite(a)||a.id-b.id)
  const best=suitable.filter(x=>recent.get(x.id)===recent.get(suitable[0].id)&&favourite(x)===favourite(suitable[0]))
  const x=best[Math.floor(Date.parse(careDate())/86400000)%best.length]
  return '<button id="dailyPick" data-piece="'+x.id+'">'+pic(x)+'<span><small>Try a different piece</small>'+itemLabel(x)+'</span><span>Preview →</span></button>'
}
function previewPick(){
  const day=current(),look=result.looks[data.index]
  const x=items.find(item=>item.id===Number($('dailyPick').dataset.piece))
  if(!x||!look||day.lock)return
  const slot=look.findIndex(t=>t.kind===x.kind)
  if(slot<0||!replacements(items,result.looks,data.index,slot,day,data.profile).some(t=>t.id===x.id))return
  const last=data.worn.find(w=>w.parts.some(t=>t.id===x.id))?.date
  const next=look.slice()
  next[slot]=x
  modal('Try a different piece','<div class="pickPreview"><div class="stage">'+next.map(pic).join('')+'</div><p>'+next.map(itemLabel).join(' · ')+'</p></div>'+
    (last?'<p><span>Last worn</span> · '+itemLabel(x)+' · '+esc(last)+'</p>':'')+
    '<p>Suggestions favour less recently worn pieces. Other days stay the same.</p><button class="primary" id="applyPick">Use and lock look</button><button class="text" id="done">Cancel</button>')
  $('applyPick').onclick=()=>applyReplacement(next)
}

function openGuide(step){
  step??=!data.profile?0:!items.some(x=>x.id>=9)?1:2
  const pages=[
    ['Style profile','Choose your colours, fit and coverage. You can change them anytime.','Edit preferences',startProfile,!!data.profile],
    ['Wardrobe','Start with one piece. Hide samples when you have a complete outfit.','Add a piece',()=>piece(),items.some(x=>x.id>=9)],
    ['Outfit planner','Pick an occasion and weather. Save a favourite or mark what you wore.','See plan',null,saved.length>0||data.worn.length>0]
  ]
  const [title,description,action,run]=pages[step]
  modal('Setup guide','<section id="setupSteps"><div class="guideSteps">'+pages.map(([name,,,,done],i)=>
    '<button data-guide="'+i+'" '+(i===step?'aria-current="step"':'')+'><b>'+(done?'✓':i+1)+'</b>'+name+'</button>').join('')+'</div>'+
    '<div class="guideArt">'+(step===0?Object.keys(palette).slice(0,6).map(swatch).join(''):step===1?items.slice(-3).map(pic).join(''):icon('Work')+icon('Dinner')+icon('Wedding'))+'</div>'+
    '<h3>'+title+'</h3><p>'+description+'</p><button class="primary" id="guideAction">'+action+'</button>'+
    '<div class="line"><button id="guideSkip" class="text">Dismiss guide</button>'+(step<2?'<button class="outline" id="guideNext">Next →</button>':'')+'</div></section>')
  const finish=()=>{
    dashboardPrefs.finish()
    $('modal').close()
    drawIntro(current())
    $('editor').focus()
  }
  for(const b of $('setupSteps').querySelectorAll('[data-guide]'))b.onclick=()=>openGuide(+b.dataset.guide)
  $('guideAction').onclick=run?()=>run():finish
  $('guideSkip').onclick=finish
  if($('guideNext'))$('guideNext').onclick=()=>openGuide(step+1)
  $('heading').tabIndex=-1
  $('heading').focus()
}
