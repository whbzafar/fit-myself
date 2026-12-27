// One observation per outfit. An explicit vote overrides wear and bookmark
// evidence. Contradictory votes for different occasions stay occasion-specific.
function styleDNA(ratings,saved,worn){
  const outfits=new Map(),traits=new Map()
  function record(parts,event,weight,source){
    const key=parts.map(x=>x.id).join('/')
    let row=outfits.get(key)
    if(!row){
      row={parts,events:new Set(),weight,source}
      outfits.set(key,row)
    }
    if(source!==row.source)return
    row.events.add(event)
    if(source==='vote'&&row.weight!==weight)row.weight=0
  }
  for(const r of ratings)record(r.parts,r.event,r.vote,'vote')
  for(const w of worn)record(w.parts,w.event,.8,'wear')
  for(const s of saved)record(s.look,s.event,.5,'save')
  for(const row of outfits.values()){
    if(!row.weight)continue
    for(const x of row.parts){
      for(const field of ['color','style','fit','fabric']){
        const value=x[field]
        if(!value||value==='Unspecified')continue
        const key=[x.kind,field,value].join('|')
        const t=traits.get(key)||{kind:x.kind,field,value,positive:0,negative:0,total:0,events:new Set(),evidence:[]}
        for(const e of row.events)t.events.add(e)
        if(row.weight>0)t.positive++
        else t.negative++
        t.evidence.push(row)
        t.total+=row.weight
        traits.set(key,t)
      }
    }
  }
  const signals=[]
  for(const t of traits.values()){
    const count=t.positive+t.negative
    if(count<2||Math.abs(t.total)/count<.35)continue
    signals.push({...t,count,weight:t.total/(count+2)})
  }
  return {size:outfits.size,signals:signals.sort((a,b)=>Math.abs(b.weight)-Math.abs(a.weight))}
}
if(typeof module!=='undefined')module.exports=styleDNA

function currentDNA(){
  return styleDNA(data.ratings,saved,data.worn)
}
function memoryNotes(){return data.memoryOff?null:data.comfort||[]}
function planWithDNA(...args){
  return planLooks(...args,data.dnaOff?[]:currentDNA().signals,null,null,memoryNotes())
}
function dnaActions(look){
  const recorded=look&&data.worn.some(w=>w.date===careDate()&&w.key===ids(look))
  return '<div class="dnaActions"><button id="dna">Style DNA<span class="dots">'+
    currentDNA().signals.filter(s=>s.field==='color'&&s.weight>0).slice(0,4).map(s=>swatch(s.value)).join('')+
    '</span> →</button>'+(look?'<button id="wear" aria-pressed="'+!!recorded+'">'+(recorded?'Worn today':'Wore this today')+'</button>':'')+'</div>'
}
function wearToday(look,day){
  const date=careDate(),key=ids(look)
  const old=data.worn.findIndex(w=>w.key===key&&w.date===date)
  if(old>=0)data.worn.splice(old,1)
  else {
    const parts=look.map(({id,kind,color,style,fit,fabric})=>({id,kind,color,style,fit,fabric}))
    data.worn.unshift({date,key,event:day.event,parts})
    data.worn.length=Math.min(30,data.worn.length)
  }
  // Keep the outfit in view so a second tap can undo today's check-in.
  persist()
  $('wear').parentElement.outerHTML=dnaActions(look)
  if($('dailyPick'))$('dailyPick').outerHTML=dailyPick(day,look)
  $('wear')?.focus({preventScroll:true})
}
function openDNA(){
  const {signals,size}=currentDNA(),p=data.profile||{},look=result.looks[data.index]
  const stated=[p.style,p.traditional&&'Traditional',p.fit,p.fabric,...(p.love||[]),p.modest&&'Modest coverage',p.long&&'Long sleeves',p.flat&&'Flat shoes'].filter(Boolean)
  const fields={color:'Colour',style:'Style',fit:'Fit',fabric:'Fabric'}
  const describe=parts=>parts.map(x=>itemLabel(items.find(y=>y.id===x.id)||{id:x.id,name:x.kind})).join(' · ')
  function evidence(row){
    const source=row.source==='vote'?(row.weight>0?'Yes':'Not for me'):row.source==='wear'?'Worn':'Saved'
    return '<div class="dnaEvidence"><b>'+source+'</b> · '+[...row.events].map(esc).join(' · ')+'<span class="sub">'+describe(row.parts)+'</span></div>'
  }
  function card(t){
    const match=look?.some(x=>x.kind===t.kind&&x[t.field]===t.value)
    return '<div class="dnaTrait"><div><strong>'+(t.field==='color'?swatch(t.value):'')+esc(t.value)+'</strong> · '+esc(t.kind)+'<span class="sub">'+fields[t.field]+' · '+[...t.events].map(esc).join(' · ')+'</span></div>'+
      '<div><b>'+(t.weight>0?'Favour':'Deprioritise')+'</b><span class="sub">'+t.positive+' positive · '+t.negative+' negative</span></div>'+
      (match?'<span class="dnaMatch">In this look</span>':'')+'<details><summary>View outfits</summary>'+t.evidence.map(evidence).join('')+'</details></div>'
  }
  modal('Personal Style DNA','<section class="dnaBody">'+
    '<div class="dnaHero"><small>Distinct outfits</small><strong>'+size+'</strong><div>'+data.ratings.length+' ratings · '+saved.length+' saved · '+data.worn.length+' wears</div></div>'+
    '<button class="outline" id="dnaMemory">Style memory</button><h3>Your choices</h3><p>'+([...new Set(stated)].map(esc).join(' · ')||'No preferences')+'</p>'+
    (p.avoid?.length?'<p>Avoid · '+p.avoid.map(esc).join(' · ')+'</p>':'')+
    '<button class="text" id="personaliseDNA">Edit preferences →</button>'+
    '<h3>Patterns across outfits</h3>'+
    '<p>Rate, save or wear two different outfits with a shared detail. A rating outweighs wear or saving. Each outfit counts once.</p>'+
    (signals.length?signals.slice(0,6).map(card).join(''):'<div class="recap">No clear pattern yet</div>')+
    (signals.length>6?'<details><summary>More patterns</summary>'+signals.slice(6).map(card).join('')+'</details>':'')+
    '<label class="dnaToggle"><input id="useDNA" type="checkbox" '+(data.dnaOff?'':'checked')+'>Use patterns across occasions</label>'+
    '<span class="sub">Occasion ratings, filters and locks still apply.</span>'+
    '<h3>Wear history</h3><p>Last 30 wears on this device</p>'+
    data.worn.map((w,i)=>'<div class="dnaHistory"><div><bdi>'+esc(w.date)+'</bdi> · '+esc(w.event)+'<span class="sub">'+describe(w.parts)+'</span></div><button class="text" data-unwear="'+i+'">Remove</button></div>').join('')+
    '<button class="primary" id="done">See plan</button></section>')
  $('dnaMemory').onclick=openMemory
  $('personaliseDNA').onclick=startProfile
  $('useDNA').onchange=e=>{
    data.dnaOff=!e.target.checked
    data.previous=''
    render()
    openDNA()
    $('useDNA').focus()
  }
  for(const b of $('inside').querySelectorAll('[data-unwear]'))b.onclick=()=>{
    data.worn.splice(Number(b.dataset.unwear),1)
    render()
    openDNA()
    $('inside').querySelector('[data-unwear]')?.focus()
  }
}
