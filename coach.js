function weatherControl(day){
  return '<label class="weather">Weather<select id="weather"><option value="">Choose conditions</option>'+
    Object.keys(weatherTips).map(k=>'<option '+(day.weather===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'
}
function coachBar(day){
  return '<button id="coach"><span aria-hidden="true">✧</span><span>Ask your style coach<span class="sub">Try “A rainy dinner with flat shoes”</span></span><span aria-hidden="true">→</span></button>'
}
function feedbackBar(look,day){
  const vote=data.ratings.find(r=>r.key===ratingKey(look,day))?.vote
  const learned=feedbackScore(look,day,data.ratings)
  return `<div class="feedback"><span>Would you wear it?</span>
    <button data-vote="1" aria-pressed="${vote===1}">Yes</button>
    <button data-vote="-1" aria-pressed="${vote===-1}">Not for me</button></div>
    ${learned>.1?'<span class="sub">Similar to a look you liked for this occasion.</span>':''}
    ${day.weather?'<p><b>'+esc(day.weather)+'</b> · '+esc(weatherTips[day.weather])+'</p>':''}`
}
function rateLook(look,day,vote){
  const key=ratingKey(look,day)
  const old=data.ratings.find(r=>r.key===key)
  data.ratings=data.ratings.filter(r=>r.key!==key)
  if(old?.vote!==vote){
    const parts=look.map(({id,kind,color,style,fit,fabric})=>({id,kind,color,style,fit,fabric}))
    data.ratings.unshift({event:day.event,key,parts,vote})
    data.ratings.length=Math.min(30,data.ratings.length)
  }
  data.focus=data.index
  data.previous=''
  render()
  const changed=ids(result.looks[data.index])!==ids(look)
  note(old?.vote===vote?'Rating removed':changed?'Feedback saved · New suggestion':'Feedback saved for '+day.event)
}
function openCoach(){
  const index=data.index
  let day={...current()},look=result.looks[index],previous='',changed=false
  modal('Style coach',`<p class="sub">Day ${index+1} · Ask about occasions, weather, hair or grooming. Messages stay here until you close the coach.</p>
    <div id="thread" role="log" aria-label="Style conversation"></div>
    <div class="prompts">${['Rainy dinner','Garden Mehndi','Job interview','Another look','Why this look?','How do I prepare?','Hair ideas'].map(t=>'<button data-ask="'+t+'">'+t+'</button>').join('')}</div>
    <form id="ask"><input aria-label="Ask your style coach" maxlength="160" required placeholder="What should I wear?"><button>Ask</button></form>
    <button class="primary" id="applyLook">Use this suggestion</button>
    <button id="forget" class="text" ${data.ratings.length?'':'hidden'}>Clear outfit feedback (${data.ratings.length})</button>`)
  $('modal').addEventListener('close',()=>{if($('thread'))$('thread').replaceChildren()},{once:true})
  const thread=$('thread'),field=$('ask').querySelector('input')
  function say(text,user=false,show=false){
    const line=document.createElement('div')
    line.className=user?'mine':'reply'
    line.textContent=text
    if(show && look)line.insertAdjacentHTML('afterbegin','<div class="row">'+look.map(pic).join('')+'</div>')
    thread.append(line)
    thread.scrollTop=thread.scrollHeight
  }
  function describe(prep=false){
    $('applyLook').disabled=!look||!!current().lock||!changed
    if(!look){
      say('No complete match. Check your available pieces, profile filters and other days. Try another occasion or add a piece.')
      return
    }
    const reasons=preference(look,data.profile||{}).reasons
    const context=[day.special||day.event,day.venue,day.weather,day.flat?'Flat shoes':'',day.long?'Long sleeves':''].filter(Boolean)
    const lines=[context.join(' · '),look.map(x=>x.name).join(' + ')]
    if(look.some(x=>x.id<9))lines.push('Includes samples.')
    lines.push(...occasions.guidance(day,look,data.profile))
    if(prep){if(!day.special)lines.push(prepTips[day.event])}
    else {
      if(!day.special)lines.push(occasionStyle(look,day.event).advice)
      lines.push(colourPlan(look,day.palette).note)
      lines.push(levels[day.level]+' or dressier · '+[...new Set(look.map(x=>x.color))].join(' + '))
      if(reasons.length)lines.push('Your preferences · '+reasons.join(' · '))
    }
    if(day.weather){
      const pick=look.find(x=>day.weather==='Hot'?['Linen','Cotton'].includes(x.fabric):day.weather==='Cold'?x.fabric==='Wool':day.weather==='Rain'?x.kind==='Shoes'&&x.flat:false)
      if(pick)lines.push('Weather match · '+pick.name+' ('+(day.weather==='Rain'?'flat shoes':pick.fabric)+')')
      lines.push(weatherTips[day.weather])
    }
    if(current().lock)lines.push('This day is locked. Unlock it in the planner to apply changes.')
    say(lines.join('\n'),false,true)
  }
  function answer(raw,label=raw){
    const question=coachKeywords(raw.trim())
    if(!question)return
    field.value=''
    say(label.trim(),true)
    if(/\b(hair|hairstyles?|haircuts?|braids?|locs|curls|beards?|grooming|moustache|mustache|shave)\b/i.test(question)){
      const saved=selectedGroom(current())
      const prompt=saved?[saved.name+' · '+saved.minutes+' min',...saved.steps].join('\n'):
        'Choose your length, texture and time to compare styles for Day '+(index+1)+'.'
      say(prompt+(changed?'\nOpening grooming will leave this outfit preview. Apply the outfit first to keep it.':''))
      const jump=document.createElement('button')
      jump.className='outline'
      jump.textContent='Open hair & grooming'
      jump.onclick=openGroom
      thread.lastElementChild.append(jump)
      thread.scrollTop=thread.scrollHeight
      return
    }
    const req=coachRequest(question,day)
    if(!req.known){
      say('I can suggest outfits for work, dinner, weddings or everyday plans. Try “Cold wedding” or “Another look”.')
      return
    }
    const next=req.next
    if(!req.another && JSON.stringify(next)===JSON.stringify(day)){describe(req.prep);return}
    changed=true
    delete next.preferred
    next.lock=''
    const old=look
    if(req.another && look)previous=ids(look)
    else if(JSON.stringify(next)!==JSON.stringify(day))previous=''
    day=next
    const plan=days.map((d,i)=>i===index?day:d)
    look=planWithDNA(items,plan,0,index,previous,data.profile,data.ratings).looks[index]
    if(req.another && old && look && ids(old)===ids(look))say('This is the only match with these settings.')
    describe(req.prep)
  }
  $('ask').onsubmit=e=>{e.preventDefault();answer(field.value)}
  for(const b of $('inside').querySelectorAll('[data-ask]'))b.onclick=()=>answer(b.dataset.ask,b.textContent)
  $('applyLook').onclick=()=>{
    if(current().lock||!look)return
    days[index]=day
    data.focus=index
    data.previous=previous
    $('modal').close()
    render()
    note('Day '+(index+1)+' updated')
  }
  $('forget').onclick=()=>{
    data.ratings=[]
    data.previous=''
    render()
    openCoach()
    $('thread').insertAdjacentHTML('afterbegin','<p>Outfit feedback cleared.</p>')
  }
  describe()
}
