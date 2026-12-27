// Styling suggestions are local and based on explicit choices.
const groomingFields={
  length:['Hair length','Short','Chin length','Shoulder length','Long','Buzzed or shaved'],
  texture:['Texture or style','Straight','Wavy','Curly','Coily','Braids or locs','Mixed or unsure'],
  time:['Time available','5 minutes','10 minutes','20 minutes'],
  finish:['Preferred finish','Natural','Polished','Off my face','Under a covering'],
  facial:['Facial hair','Skip','Stubble','Beard','Moustache','Clean shave']
}
const textureNotes={
  Straight:'Follow your natural part. Smooth the surface with your fingers or a comb.',
  Wavy:'Lift the roots with your fingertips and gently scrunch the ends to keep the waves together.',
  Curly:'Reshape a few face-framing curls around a finger and leave the other curl groups together.',
  Coily:'Lift at the roots with your fingertips. Shape the outline with your palms, keeping the ends grouped.',
  'Braids or locs':'Follow the existing parting. Move whole sections together and keep the roots loose.',
  'Mixed or unsure':'Follow the way each section falls. Start at the front and adjust one section at a time.'
}
const beardNotes={
  Skip:'',
  Beard:'Comb the beard in its usual direction. Check the outline at your cheeks and neckline from both sides.',
  Moustache:'Guide each side out from the centre. Check the lip line and balance the tips.',
  Stubble:'Check the outline in even light. If you trim, use your usual guard for a consistent length.',
  'Clean shave':'Allow time for your usual shave. Check the jawline and sideburns in a second mirror.'
}
const cuts={
  Short:'Keep the crown long enough to rest in its natural direction. Show me the shape around the ears before shortening the sides.',
  'Chin length':'Keep the outline at my chin. Show me how the front will sit when tucked back.',
  'Shoulder length':'Keep the ends at my shoulders. Leave enough length in front to pin back.',
  Long:'Keep my length and show me exactly how much you would take off the ends before trimming.',
  'Buzzed or shaved':'Please confirm the length or guard with me first. Keep the outline close to its natural shape.'
}
function groomingIdeas(p,day){
  const short=p.length==='Short',long=['Shoulder length','Long'].includes(p.length)
  const bare=p.length==='Buzzed or shaved',covered=p.finish==='Under a covering'
  const textured=['Curly','Coily'].includes(p.texture),braided=p.texture==='Braids or locs'
  const options=[]
  function add(name,minutes,finish,step,tool=''){
    if(minutes>parseInt(p.time))return
    let score=finish===p.finish?5:0
    if(day.event==='Work'||day.event==='Wedding')score+=finish==='Polished'?2:0
    if(day.event==='Dinner'&&minutes>5)score++
    if(day.event==='Everyday'&&minutes<5)score++
    if(['Hot','Rain'].includes(day.weather)&&finish==='Off my face')score+=3
    if(day.weather==='Cold'&&finish==='Natural')score++
    options.push({name,minutes,finish,step,tool,score})
  }
  if(covered){
    add('Smooth base',3,p.finish,long?'Gather the length low with a soft tie and spread it flat under your usual covering.':'Arrange a flat, comfortable base under your usual covering. Check the front edge in a mirror.',long?'Soft tie':'')
    add('Balanced drape',5,p.finish,'Set the covering in your usual way. Balance the folds on each side and check that you can turn your head comfortably.')
  }else if(bare){
    add('Natural outline',2,'Natural','Check the outline around both ears and the nape in a second mirror. Brush away any loose clippings.')
    add('Clean contours',4,'Polished','Use side lighting to compare the temples and neckline. Pair the close shape with a neat collar or a simple accessory.')
  }else{
    add(braided?'Free fall':textured?'Defined texture':p.texture==='Wavy'?'Soft waves':'Natural fall',3,'Natural',
      short?'Use your palms to shape the sides and keep the crown soft.':'Let the ends settle, then move one front section behind your shoulder or ear.')
    add(braided?'Side-swept sections':textured?'Sculpted side part':'Soft side part',5,'Polished',
      braided?'Sweep a few sections to one side using the existing rows. Leave the remainder in place.':'Trace a part above the outer edge of one eyebrow. Set the smaller side close and leave volume on the other.')
    add(long?'Low gather':short?'Brushed back':'Temple tuck',4,'Off my face',
      long?'Gather the hair just above the nape with a soft tie. Loosen the front slightly and check the side view.':
      short?'Guide the front away from the forehead with your fingers. Keep the sides close to the head.':
      'Take a small section from each temple and secure it just above the ear.',long?'Soft tie':short?'':'Two clips')
    if(long)add(braided?'Low folded loop':'Low twist',9,'Polished',
      'Gather loosely at the nape. Fold the length under once and secure it with a wide tie. Leave the ends out if the fold feels bulky.','Wide tie')
    if(!short)add('Half-up sweep',8,'Off my face','Bring the sections above your ears together at the back. Secure them with a clip and leave the lower section free.','Clasp clip')
    if(!short&&!braided)add('Twisted crown',15,'Polished','Twist one small section back from each temple. Cross them behind the crown and secure with pins. Leave the rest loose.','Hair pins')
  }
  const context={
    Wedding:'Try the finished shape with any headwear or accessories before the event.',
    Work:'Check the front and side views against your collar or neckline.',
    Dinner:'Look at the silhouette in softer light and keep one detail in focus.',
    Everyday:'Move your head as you would on a walk and adjust anything that shifts.'
  }
  const weather={
    Hot:'Check how the style feels around your neck in the heat.',
    Cold:'Try your scarf or hat on and off once before leaving.',
    Rain:'Pack an umbrella and allow a moment to reset the shape on arrival.',
    Mild:'Check the shape after a few minutes outdoors.'
  }
  const brief=[bare?'Close cut':p.texture+' · '+p.length,p.finish+' finish for '+(day.special||day.event).toLowerCase()+'.',
    braided&&!bare?'Keep my existing braids or locs intact. Discuss any changes to length with me first.':cuts[p.length],
    textured&&!bare?'Please check the resting length with my natural texture.':'',
    covered?'I wear a head covering and want an easy, low-profile base.':'',
    'My usual styling budget is '+p.time+'. Please show me how to recreate it.',
    beardNotes[p.facial]?'Facial hair preference — '+p.facial+'.':''].filter(Boolean).join('\n')
  return options.sort((a,b)=>b.score-a.score||b.minutes-a.minutes).map(o=>({...o,brief,
    steps:[!bare&&!covered?textureNotes[p.texture]:'',o.step,beardNotes[p.facial],context[day.event],weather[day.weather]].filter(Boolean)
  }))
}
function selectedGroom(day){
  const p=day.groom
  if(!p)return null
  const options=groomingIdeas(p,day)
  return options.find(x=>x.name===p.choice)||options[0]
}
if(typeof module!=='undefined')module.exports={groomingIdeas,groomingFields,selectedGroom}

function groomingButton(day){
  const idea=selectedGroom(day)
  return `<button id="groom"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l13 13M8 16L21 3M14 10l-4 4"/></svg><span>Hair &amp; grooming<span class="sub">${idea?esc(idea.name)+' · '+idea.minutes+' min':'Find a style for Day '+(data.index+1)}</span></span><span>→</span></button>`
}
function openGroom(){
  const day=current()
  const defaults={length:'Short',texture:'Mixed or unsure',time:'10 minutes',finish:'Natural',facial:'Skip'}
  const p={...defaults,...day.groom}
  const fields=Object.entries(groomingFields).map(([name,[label,...values]])=>
    `<label>${label}<select name="${name}">${values.map(v=>`<option ${p[name]===v?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`).join('')
  modal('Hair &amp; grooming',`<div id="grooming">
    <div class="gContext"><small>Day 0${data.index+1}　 /　${esc(day.special||day.event)}${day.weather?' · '+esc(day.weather):''}</small>
    <p>Choose a look for today’s length. Times cover hair styling only.</p></div>
    <form id="gFields" class="grid">${fields}</form>
    <h3>Compare styles</h3><div id="gChoices"></div>
    <section aria-live="polite" id="gResult"></section>
    <details id="brief"><summary>Barber or stylist note</summary><p id="noteText"></p><button class="outline" id="getBrief">Download note</button></details>
    <label class="gSchedule"><input id="scheduleGroom" type="checkbox" ${day.groom?.schedule===false?'':'checked'}>Include in My plan → Prepare and calendar export</label>
    <span class="sub">Your choices stay in this browser and are excluded from the guest guide. The calendar uses a general grooming reminder.</span>
    <button class="primary" id="saveGroom">Save for Day ${data.index+1}</button>
    ${day.groom?'<button class="text" id="forgetGroom">Remove this day’s grooming plan</button>':''}
    </div>`)
  const form=$('gFields')
  let ideas,chosen
  function select(i){
    chosen=ideas[i]
    for(const b of $('gChoices').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.idea===i))
    $('gResult').innerHTML=`<small>${esc(chosen.finish)} · ${chosen.minutes} min</small><h3>${esc(chosen.name)}</h3>
      <ol>${chosen.steps.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>
      ${chosen.tool?'<b>Bring · '+esc(chosen.tool)+'</b>':''}`
    $('noteText').textContent=chosen.name+'\n'+chosen.brief
  }
  function refresh(initial=false){
    for(const field of form.elements)p[field.name]=field.value
    const bare=p.length==='Buzzed or shaved'
    form.elements.texture.closest('label').hidden=bare
    form.elements.finish.querySelectorAll('option').forEach(o=>{o.disabled=bare&&o.value==='Off my face'})
    if(bare&&p.finish==='Off my face')form.elements.finish.value=p.finish='Natural'
    ideas=groomingIdeas(p,day)
    $('gChoices').innerHTML=ideas.map((x,i)=>`<button data-idea="${i}">${esc(x.name)}<span>${x.minutes} min</span></button>`).join('')
    for(const b of $('gChoices').querySelectorAll('button'))b.onclick=()=>select(+b.dataset.idea)
    select(initial?Math.max(0,ideas.findIndex(x=>x.name===p.choice)):0)
  }
  form.onchange=()=>refresh()
  refresh(true)
  $('getBrief').onclick=()=>downloadPlan('Fit-Raho-stylist.txt',$('noteText').textContent)
  function finish(remove){
    if(remove)delete day.groom
    else day.groom={...p,choice:chosen.name,schedule:$('scheduleGroom').checked}
    // Only generic reminders are stored in the shared task completion log.
    data.finished=data.finished?.filter(key=>{
      const [,offset,,event,label]=JSON.parse(key)
      return !(event===day.event && label==='Set aside time for hair and grooming' && offset===data.index)
    })
    $('modal').close()
    render()
    $('groom').focus({preventScroll:true})
    note($('privacy').textContent.includes('temporary')?'Changes are temporary in this browser':remove?'Grooming plan removed':'Grooming saved for Day '+(data.index+1))
  }
  $('saveGroom').onclick=()=>finish(false)
  if($('forgetGroom'))$('forgetGroom').onclick=()=>finish(true)
}
