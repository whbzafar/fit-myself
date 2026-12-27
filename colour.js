// Comparisons describe the wearer's own choices, never a physical classification.
const colourPairs=[['Sand','Sky'],['Rose','Blue'],['Brown','Ink']]
function colourDirection(votes){
  const n=votes.reduce((sum,v)=>sum+v,0)
  return n>=2?'Warm leaning':n<=-2?'Cool leaning':'Neutral blend'
}
function personalColours(votes,profile={},items=[]){
  const direction=colourDirection(votes)
  const base=direction==='Warm leaning'?['Sand','Rose','Brown','Ivory','Olive']:
    direction==='Cool leaning'?['Sky','Blue','Ink','Wine','Black']:['Ivory','Ink','Olive','Rose','Sky']
  const picked=colourPairs.flatMap(([warm,cool],i)=>votes[i]===1?[warm]:votes[i]===-1?[cool]:[])
  const owned=items.filter(x=>x.id>=9&&x.available).map(x=>x.color)
  const choices=[...picked,...(profile.love||[]),...base.filter(c=>owned.includes(c)),...base,...colourPairs.flat(),'Ivory','Black','Wine','Olive']
  return [...new Set(choices)].filter(c=>!profile.avoid?.includes(c)).slice(0,5)
}
function oppositeHue(hex){
  const rgb=hex.slice(1).match(/../g).map(h=>parseInt(h,16))
  const sum=Math.min(...rgb)+Math.max(...rgb)
  return '#'+rgb.map(v=>(sum-v).toString(16).padStart(2,'0')).join('')
}
function colourCounts(items){
  const map=new Map()
  for(const x of items.filter(x=>x.id>=9)){
    const row=map.get(x.color)||{colour:x.color,count:0,available:0}
    row.count++
    if(x.available)row.available++
    map.set(x.color,row)
  }
  return [...map.values()].sort((a,b)=>b.count-a.count)
}
function occasionColours(day,colours,profile={}){
  const ideas={
    Work:['Ink','Ivory','Brown'],Wedding:['Wine','Sand','Ink'],
    Everyday:['Sky','Blue','Ivory'],Dinner:['Rose','Ink','Black']
  }
  const special={
    Graduation:['Ivory','Ink','Black'],Presentation:['Sky','Ink','Black'],
    Travel:['Olive','Ink','Brown'],Mehndi:['Rose','Olive','Sand'],
    Eid:['Ivory','Olive','Brown'],Diwali:['Wine','Sand','Brown'],
    Christmas:['Wine','Ink','Black'],Holiday:['Sky','Sand','Ivory']
  }
  const suggestions=special[day.special]||ideas[day.event]
  const allowed=[...new Set([...suggestions,...colours,'Ivory','Ink','Brown','Black','Sand','Sky','Rose','Olive','Wine','Blue'])].filter(c=>!profile.avoid?.includes(c))
  const first=allowed.find(c=>colours.includes(c))||allowed[0]
  const second=allowed.find(c=>c!==first)||first
  return first?[first,second,allowed.find(c=>c!==first&&c!==second)||second]:[]
}
function colourPassport(canvas,shades,hex,tr){
  const ctx=canvas.getContext('2d')
  ctx.textAlign='left'
  ctx.fillStyle='#f8f4ed'
  ctx.fillRect(0,0,1080,1350)
  ctx.fillStyle='#69243c'
  ctx.font='italic bold 61px Georgia,serif'
  ctx.fillText('Fit Raho',75,113)
  ctx.fillRect(75,157,930,3)
  ctx.fillStyle='#30202a'
  ctx.font='70px Georgia,serif'
  ctx.fillText(tr('Colour passport'),75,258,912)
  ctx.fillStyle='#735c60'
  ctx.font='30px Arial,sans-serif'
  ctx.fillText(tr('My colours'),75,342,410)
  ctx.textAlign='right'
  ctx.fillText(tr('Opposite hues'),1005,342,430)
  const h=850/shades.length
  shades.forEach((c,i)=>{
    const y=380+i*h,other=oppositeHue(hex[c])
    ctx.fillStyle=hex[c]
    ctx.fillRect(75,y,318,h-14)
    ctx.fillStyle=other
    ctx.fillRect(856,y,149,h-14)
    ctx.fillStyle='#312028'
    ctx.textAlign='left'
    ctx.font='45px Georgia,serif'
    ctx.fillText(tr(c),427,y+h/2-14,394)
    ctx.font='27px monospace'
    ctx.fillText(hex[c].toUpperCase(),427,y+h/2+34)
    ctx.textAlign='right'
    ctx.fillText(other.toUpperCase(),825,y+h/2+34)
  })
  ctx.fillStyle='#69243c'
  ctx.fillRect(75,1278,930,3)
}
if(typeof module!=='undefined')module.exports={personalColours,colourDirection,oppositeHue,colourCounts,occasionColours,colourPassport}

function colourButton(){
  const shades=personalColours(data.colourVotes||[0,0,0],data.profile,items)
  return '<button id="colourLab"><span>Personal colours<span class="sub">Compare shades · Colour passport</span></span><span class="dots">'+shades.map(swatch).join('')+'</span>→</button>'
}
function openColours(){
  const d=current(),index=data.index
  const profile=data.profile||{}
  const allowed=Object.keys(palette).filter(c=>!profile.avoid?.includes(c))
  let votes=data.colourVotes?.slice()||[0,0,0],step=0
  const tones=()=>personalColours(data.colourVotes||[0,0,0],profile,items)
  const suggestion=()=>occasionColours(d,tones(),profile)
  let mix=suggestion(),single=false
  modal('Personal colours','<div class="tripTabs" id="colourTabs">'+['My colours','Simulator','Wardrobe'].map((name,i)=>'<button data-colourtab="'+i+'">'+name+'</button>').join('')+'</div><section id="colourBody"></section>')
  const body=$('colourBody')
  const tab=i=>{
    for(const b of $('colourTabs').children)b.setAttribute('aria-pressed',String(+b.dataset.colourtab===i))
    $('modal').scrollTop=0
  }
  const band=shades=>'<div class="colourBand">'+shades.map(c=>'<span><i style="background:'+palette[c]+'"></i>'+c+'</span>').join('')+'</div>'
  const noShades='<p>All colours are excluded. Review your style profile.</p><button id="profileColours" class="outline">Edit preferences</button>'
  function empty(){
    body.innerHTML=noShades+(data.colourVotes?'<button class="text" id="clearColours">Clear comparison</button>':'')
    if($('clearColours'))$('clearColours').onclick=()=>{delete data.colourVotes;saveChanges()}
    $('profileColours').onclick=()=>startProfile()
  }
  function overview(){
    tab(0)
    votes=data.colourVotes?.slice()||[0,0,0]
    const shades=tones()
    if(!shades.length)return empty()
    body.innerHTML='<small>'+(data.colourVotes?'Your comparison':'Starting palette')+'</small><h3>'+(data.colourVotes?colourDirection(votes):'Find your colours')+'</h3>'+
      band(shades)+'<p>Compare warm and cool shades near your face in the same light. This records your preferences and cannot determine skin undertone.</p>'+
      '<button class="primary" id="compareColours">'+(data.colourVotes?'Compare again':'Compare shades')+'</button>'+
      '<div class="colourIdea"><small>'+esc(d.special||d.event)+'</small><h3>Try this combination</h3>'+band(suggestion())+
      '<button class="text" id="simulateIdea">Open simulator →</button></div>'+
      '<p class="sub">Palette ideas respect your exclusions. Always check the invitation.</p>'+
      '<button class="outline" id="passport">Colour passport →</button>'+
      (data.colourVotes?'<button class="text" id="clearColours">Clear comparison</button>':'')
    $('compareColours').onclick=()=>{step=0;compare()}
    $('simulateIdea').onclick=()=>{mix=suggestion();single=false;simulate()}
    $('passport').onclick=passport
    if($('clearColours'))$('clearColours').onclick=()=>{delete data.colourVotes;saveChanges()}
  }
  function saveChanges(){
    const stored=persist()
    $('colourLab').outerHTML=colourButton()
    votes=data.colourVotes?.slice()||[0,0,0]
    mix=suggestion()
    overview()
    if(!stored)body.insertAdjacentHTML('afterbegin','<p role="alert">Storage unavailable. Changes are temporary.</p>')
  }
  function compare(){
    const pair=colourPairs[step]
    body.innerHTML='<small>'+(step+1)+' / 3</small><h3>Which would you wear?</h3>'+
      '<div class="drapes">'+pair.map((c,i)=>'<button data-tone="'+(i===0?1:-1)+'" aria-pressed="'+(votes[step]===(i===0?1:-1))+'"><i style="background:'+palette[c]+'"></i>'+c+'</button>').join('')+'</div>'+
      '<button id="eitherTone" class="outline" data-tone="0" aria-pressed="'+(votes[step]===0)+'">Either or unsure</button>'+
      '<div class="line"><button class="text" id="toneBack">Back</button><button id="nextTone" class="primary">'+(step===2?'Save comparison':'Next')+'</button></div>'
    for(const b of body.querySelectorAll('[data-tone]'))b.onclick=()=>{
      votes[step]=+b.dataset.tone
      for(const other of body.querySelectorAll('[data-tone]'))other.setAttribute('aria-pressed',String(other===b))
    }
    $('toneBack').onclick=()=>{if(!step)return overview();step--;compare()}
    $('nextTone').onclick=()=>{
      if(step===2){data.colourVotes=votes.slice();saveChanges();return}
      step++
      compare()
    }
    body.querySelector('h3').tabIndex=-1
    body.querySelector('h3').focus()
  }
  function passport(){
    body.innerHTML='<canvas width="1080" height="1350" id="passportArt"></canvas><p class="sub">Opposite hues are pairing ideas. The card contains only colours and codes.</p>'+
      '<div class="line"><button id="backColours" class="text">Back</button><button class="primary" id="downloadColours">Download PNG</button><button class="outline" id="shareColours" hidden>Share card</button></div><div id="colourStatus" role="status"></div>'
    colourPassport($('passportArt'),tones(),palette,displayPrefs.translate)
    const output=share=>exportCard($('passportArt'),'Fit-Raho-colours.png',share,t=>$('colourStatus').textContent=t)
    $('downloadColours').onclick=()=>output(false)
    $('shareColours').hidden=!(navigator.share&&navigator.canShare)
    $('shareColours').onclick=()=>output(true)
    $('backColours').onclick=overview
    $('modal').scrollTop=0
  }
  function simulate(){
    tab(1)
    if(!allowed.length)return empty()
    const reserved=new Set(result.looks.filter((_,i)=>i!==index).map(look=>look[0].id))
    const owned=items.filter(x=>x.id>=9&&!reserved.has(x.id))
    const trial={...d,lock:'',preferred:''}
    const personal=planWithDNA(owned,[trial],0,0,'',{...profile,love:[...new Set([...(profile.love||[]),...tones()])]},data.ratings).looks[0]
    const slots=single?['One-piece','Shoes']:['Top','Bottom','Shoes']
    const keys=single?[0,2]:[0,1,2]
    body.innerHTML='<small>'+esc(d.special||d.event)+' · Day '+(index+1)+'</small>'+
      '<label class="rule"><input type="checkbox" id="oneGarment" '+(single?'checked':'')+'>One-piece</label>'+
      (personal?'<button class="outline" id="ownColours">Try colours I own</button>':'')+
      '<div class="mixSlots">'+slots.map((kind,i)=>'<label><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+garmentShapes[kind]+'"/></svg>'+kind+'<select data-slotcolour="'+keys[i]+'">'+allowed.map(c=>'<option value="'+c+'" '+(mix[keys[i]]===c?'selected':'')+'>'+c+'</option>').join('')+'</select></label>').join('')+'</div>'+
      '<div id="mixResult" aria-live="polite"></div><button class="text" id="resetMix">Reset colours</button>'
    $('oneGarment').onchange=e=>{single=e.target.checked;simulate()}
    if(personal)$('ownColours').onclick=()=>{
      single=personal.length===2
      mix=[personal[0].color,single?mix[1]:personal[1].color,personal.at(-1).color]
      simulate()
    }
    $('resetMix').onclick=()=>{mix=suggestion();simulate()}
    function paint(){
      const chosen=keys.map(k=>mix[k])
      body.querySelectorAll('.mixSlots path').forEach((path,i)=>path.setAttribute('fill',palette[chosen[i]]))
      const harmony=colourPlan(chosen.map(color=>({color})))
      const pool=owned.filter(x=>chosen[slots.indexOf(x.kind)]===x.color)
      const pick=planWithDNA(pool,[trial],0,0,'',profile,data.ratings).looks[0]
      const apply=pick&&!d.lock&&result.looks.length
      $('mixResult').innerHTML='<h3>'+harmony.title+'</h3><p>'+esc(harmony.note)+'</p>'+
        (pick?'<div class="row">'+pick.map(pic).join('')+'</div><p>'+pick.map(itemLabel).join(' · ')+'</p>':'<p>No exact match in your available clothes.</p>')+
        (d.lock?'<p>Unlock this day to change it.</p>':!result.looks.length?'<p>Resolve the plan conflict first.</p>':'')+
        (apply?'<button id="applyColours" class="primary">Use and lock look</button>':'')
      if(apply)$('applyColours').onclick=()=>applyReplacement(pick)
    }
    for(const select of body.querySelectorAll('select'))select.onchange=()=>{mix[+select.dataset.slotcolour]=select.value;paint()}
    paint()
  }
  function wardrobeColours(){
    tab(2)
    const rows=colourCounts(items),total=rows.reduce((sum,row)=>sum+row.count,0)
    body.innerHTML='<h3>Wardrobe colours</h3><p>'+total+' pieces · Samples excluded</p>'+
      rows.map(row=>'<div class="colourCount">'+swatch(row.colour)+'<b>'+row.colour+'</b><progress aria-label="'+row.colour+'" max="'+total+'" value="'+row.count+'"></progress><span>'+row.count+' · '+Math.round(row.count/total*100)+'%</span><span class="sub">'+row.available+' available</span></div>').join('')+
      (!total?'<p>Add your clothes for accurate comparisons.</p>':'')+'<button class="outline" id="edit">Review wardrobe</button>'
  }
  for(const b of $('colourTabs').children)b.onclick=()=>[overview,simulate,wardrobeColours][+b.dataset.colourtab]()
  overview()
}
