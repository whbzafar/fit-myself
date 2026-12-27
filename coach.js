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
    <button class="text" id="styleMemory">Style memory</button>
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
// All constraints live in this dialog. Only the accepted outfit enters the plan.
function openCoach(){
  const today=careDate(),start=data.start||today
  const at=i=>days[i]||{...newDay(),event:'Everyday',level:1}
  const base=i=>({index:i,day:{...at(i)},look:result.looks[i],keep:[],skip:[],avoid:[],own:false,changed:false})
  let state=base(data.index),history=[]
  const prompts=['Tomorrow','Keep the top','Swap shoes','My clothes only','Another look','Rainy dinner','Garden Mehndi','Job interview','Why this look?','How do I prepare?','Hair ideas']
  modal('Personal stylist',`<section id="stylist">
    <div class="stylistLine"><small id="targetDay"></small><button id="rewind" class="text">Undo</button></div>
    <div id="thread" role="log" aria-label="Style conversation"></div>
    <div class="prompts">${prompts.map(t=>'<button data-ask="'+t+'">'+t+'</button>').join('')}</div>
    <form id="ask"><input aria-label="Ask your style coach" maxlength="160" required placeholder="What should I wear?"><button>Ask</button></form>
    <button class="primary" id="applyLook">Use this suggestion</button>
    <div class="sub">On-device suggestions · Chat clears when closed</div>
    <button id="forget" class="text" ${data.ratings.length?'':'hidden'}>Clear outfit feedback (${data.ratings.length})</button></section>`)
  const thread=$('thread'),field=$('ask').querySelector('input')
  $('modal').addEventListener('close',()=>{thread.replaceChildren();field.value=''},{once:true})
  function say(text,user=false){
    const line=document.createElement('div')
    line.className=user?'mine':'reply'
    line.textContent=text
    thread.append(line)
    while(thread.childElementCount>30)thread.firstChild.remove()
    thread.scrollTop=thread.scrollHeight
    return line
  }
  function describe(prep=false,why=false){
    const {day,index,look,own,avoid,keep}=state
    const locked=!!days[index]?.lock
    $('rewind').disabled=!history.length
    $('targetDay').textContent='Day '+(index+1)+' · '+dateShift(start,index)+(data.start?'':' · '+displayPrefs.translate('Day 1 = today'))
    $('applyLook').disabled=!look||locked||!state.changed
    const context=[day.special||day.event,day.venue,day.weather,day.flat?'Flat shoes':'',day.long?'Long sleeves':'',own?'My clothes only':''].filter(Boolean)
    if(!look){
      const line=say(context.join(' · ')+'\n')
      const tip=document.createElement('p')
      tip.textContent=own&&!items.some(x=>x.available&&x.id>=9)?'No personal pieces are available. Add clothes in Wardrobe or undo this request.':
        keep.length?'A piece you kept conflicts with this request. Undo or start over.':
        'No complete match. Check your available pieces, profile filters and other days. Try another occasion or add a piece.'
      line.append(tip)
      const retry=document.createElement('button')
      retry.className='outline'
      retry.textContent='Start over'
      retry.onclick=()=>answer('reset',retry.textContent)
      line.append(retry)
      thread.scrollTop=thread.scrollHeight
      return
    }
    const line=say('')
    const reasons=preference(look,data.profile||{}).reasons
    const details=[...occasions.guidance(day,look,data.profile)]
    if(!day.special)details.push(prep?prepTips[day.event]:occasionStyle(look,day.event).advice)
    details.push(colourPlan(look,day.palette).note)
    if(reasons.length)details.push('Your preferences · '+reasons.join(' · '))
    if(feedbackScore(look,day,data.ratings)>.1)details.push('Similar to a look you liked for this occasion.')
    if(day.weather)details.push(weatherTips[day.weather])
    line.innerHTML='<strong>'+esc(context.join(' · '))+'</strong><div class="stylistLook">'+look.map(x=>
      '<div>'+pic(x)+'<span>'+itemLabel(x)+'</span></div>').join('')+'</div>'+
      '<div class="stylistLine"><span class="dots">'+[...new Set(look.map(x=>x.color))].map(swatch).join('')+'</span><span>'+levels[day.level]+' · '+(look.some(x=>x.id<9)?'Includes samples.':'My clothes only')+'</span></div>'+
      (keep.length?'<div>Keep · '+look.filter(x=>keep.includes(x.id)).map(itemLabel).join(' · ')+'</div>':'')+
      (avoid.length?'<div>Avoid · '+avoid.join(' · ')+'</div>':'')+
      (locked?'<p>This day is locked. Unlock it in the planner to apply changes.</p>':'')+
      '<details '+(prep||why?'open':'')+'><summary>'+(prep?'How do I prepare?':'Why this look?')+'</summary>'+esc(details.join('\n'))+'</details>'
    thread.scrollTop=line.offsetTop-thread.offsetTop
  }
  function remember(){
    history.push(state)
    if(history.length>15)history.shift()
  }
  function undo(){
    if(!history.length)return
    state=history.pop()
    say('Undo',true)
    describe()
  }
  function answer(raw,label=raw){
    if(!raw.trim())return
    field.value=''
    let message=raw.trim()
    for(const prompt of prompts)message=message.replaceAll(displayPrefs.translate(prompt),prompt)
    const q=coachKeywords(message).toLowerCase()
      .replace(/کل|غدًا|غدا|कल/g,' tomorrow ').replace(/آج|اليوم|आज/g,' today ')
    if(/^undo$/.test(q.trim()))return undo()
    say(label.trim(),true)
    $('applyLook').disabled=true
    const relative=/\b(tomorrow|today)\b/.exec(q)
    const numbered=/\bday\s*(\d+)\b/.exec(q)
    const target=relative?dateShift(today,relative[1]==='tomorrow'?1:0):null
    const index=target?[0,1,2].find(i=>dateShift(start,i)===target):numbered?Number(numbered[1])-1:state.index
    if(!Number.isInteger(index)||index<0||index>2||index>days.length){
      say('That day is outside this plan. Choose an existing day or the next day.')
      return
    }
    const before=index===state.index?state:base(index)
    if(/\b(hair|hairstyles?|haircuts?|braids?|locs|curls|beards?|grooming|moustache|mustache|shave)\b/i.test(q)){
      if(index!==data.index)return say('Open that day in the planner for grooming.')
      const saved=selectedGroom(current())
      const line=say((saved?[saved.name+' · '+saved.minutes+' min',...saved.steps].join('\n'):
        'Choose your length, texture and time to compare styles for Day '+(index+1)+'.')+
        (state.changed?'\nOpening grooming will leave this outfit preview. Apply the outfit first to keep it.':''))
      const jump=document.createElement('button')
      jump.className='outline'
      jump.textContent='Open hair & grooming'
      jump.onclick=openGroom
      line.append(jump)
      thread.scrollTop=thread.scrollHeight
      return
    }
    const req=coachRequest(q,before.day)
    const next={...before,day:req.next,keep:[...before.keep],skip:[...before.skip],avoid:[...before.avoid]}
    let change=index!==state.index||JSON.stringify(req.next)!==JSON.stringify(before.day)
    if(/\b(reset|start over)\b/.test(q)){remember();state=base(data.index);describe();return}
    if(/\b(my (own )?(clothes|wardrobe) only|only my (own )?(clothes|wardrobe)|no samples|without samples)\b/.test(q)){next.own=true;change=true}
    if(/\b(allow|include|use) samples\b/.test(q)){next.own=false;change=true}
    for(const c of Object.keys(palette)){
      if(new RegExp('\\b(no|without|avoid|skip) '+c+'\\b','i').test(q)){
        if(!next.avoid.includes(c))next.avoid.push(c)
        change=true
      }
    }
    const reserved=new Set(result.looks.filter((_,i)=>i!==index).map(l=>l[0].id))
    const pool=items.filter(x=>!reserved.has(x.id)&&(!next.own||x.id>=9)&&!next.avoid.includes(x.color))
    const named=items.filter(x=>x.name.length>=3&&message.toLowerCase().includes(x.name.toLowerCase())).sort((a,b)=>b.name.length-a.name.length)[0]
    const bind=(kind,id)=>{
      next.keep=next.keep.filter(k=>items.find(x=>x.id===k)?.kind!==kind)
      next.keep.push(id)
      next.skip=next.skip.filter(k=>k!==id)
      change=true
    }
    if(named&&!next.avoid.includes(named.color)){
      if(items.filter(x=>x.name.toLowerCase()===named.name.toLowerCase()).length>1)return say('Several pieces share that name. Rename one in Wardrobe.')
      const prefix=message.toLowerCase().split(named.name.toLowerCase())[0].trim()
      if(/\b(no|avoid|without|skip)( the| my)?$/.test(prefix)){
        next.skip.push(named.id)
        next.keep=next.keep.filter(id=>id!==named.id)
        change=true
      }else bind(named.kind,named.id)
    }
    let swap=false
    for(const match of q.matchAll(/\b(keep|swap|change|replace|different)\s+(?:(?:the|my|these|this|same)\s+)*(top|shirt|tee|bottoms?|trousers|pants|jeans|shoes?|sneakers|dress|one-piece)\b/g)){
      const kind=/^(top|shirt|tee)/.test(match[2])?'Top':/^(shoe|sneaker)/.test(match[2])?'Shoes':/^(dress|one)/.test(match[2])?'One-piece':'Bottom'
      const x=before.look?.find(y=>y.kind===kind)
      if(!x)return say('Choose a look with that piece first.')
      if(match[1]==='keep')bind(x.kind,x.id)
      else{
        swap=true
        next.keep=next.keep.filter(id=>id!==x.id)
        next.skip=[x.id]
        change=true
      }
    }
    if(!change&&!req.another){
      if(!req.known&&!relative&&!numbered)return say('Try “Tomorrow for dinner”, “Keep the top”, “Swap shoes” or “Avoid black”.')
      describe(req.prep,true)
      return
    }
    next.day.lock=''
    delete next.day.preferred
    const fixed=swap?before.look.filter(x=>!next.skip.includes(x.id)).map(x=>x.id):[]
    const required=[...next.keep,...fixed]
    const accept=look=>required.every(id=>look.some(x=>x.id===id))&&!look.some(x=>next.skip.includes(x.id))
    const previous=req.another&&before.look?ids(before.look):''
    next.look=planLooks(pool,[next.day],0,0,previous,data.profile,data.ratings,data.dnaOff?[]:currentDNA().signals,accept,null,memoryNotes()).looks[0]
    next.changed=true
    remember()
    state=next
    if(req.another&&before.look&&next.look&&ids(before.look)===ids(next.look))say('This is the only match with these settings.')
    describe(req.prep)
  }
  $('rewind').onclick=undo
  $('ask').onsubmit=e=>{e.preventDefault();answer(field.value)}
  for(const b of $('inside').querySelectorAll('[data-ask]'))b.onclick=()=>answer(b.dataset.ask,b.textContent)
  $('applyLook').onclick=()=>{
    const {day,look,index,changed}=state
    if(!look||!changed||days[index]?.lock)return
    const plan=days.map((d,i)=>result.looks[i]&&!d.lock?{...d,preferred:ids(result.looks[i])}:d)
    plan[index]={...day,preferred:ids(look)}
    const test=planWithDNA(items,plan,0,index,'',data.profile,data.ratings)
    if(!test.looks[index]||ids(test.looks[index])!==ids(look))return say('No complete match. Review the other days first.')
    try{writeRecord({...data,days:plan,index,focus:index,previous:''})}
    catch{return say('Could not save changes. Check browser storage.')}
    days.splice(0,days.length,...plan)
    data.focus=data.index=index
    data.previous=''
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
