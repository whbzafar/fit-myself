// For up to three days, checking each subset finds competing claims on tops.
// Bottoms and shoes can be reused, so they only affect single-day feasibility.
function wardrobeCheck(items,days,profile={}){
  const check=typeof module!=='undefined'?require('./planner').eligiblePiece:eligiblePiece
  const owned=items.filter(x=>x.id>=9)
  const failures=[],candidates=[],coverage=[]
  for(const [i,day] of days.entries()){
    const good=owned.filter(x=>check(x,day,profile))
    const byKind=kind=>good.filter(x=>x.kind===kind)
    const tops=byKind('Top'),bottoms=byKind('Bottom'),one=byKind('One-piece'),shoes=byKind('Shoes')
    const pool=[...one,...(bottoms.length?tops:[])]
    const missing=[]
    if(!shoes.length)missing.push(day.flat||profile.flat?'flat shoes':'shoes')
    if(!pool.length){
      const sleeve=day.long||profile.long||(profile.modest||day.modest)?'long-sleeved ':''
      const length=(profile.modest||day.modest)?'full-length ':''
      missing.push(!tops.length&&!bottoms.length?'a '+sleeve+length+'one-piece or a top and bottom':
        !tops.length?'a '+sleeve+'top or one-piece':'a '+length+'bottom or a '+sleeve+length+'one-piece')
    }
    const label='Day '+(i+1)+' · '+(day.special||day.event)
    const restrictions=[]
    if(profile.avoid?.length)restrictions.push('excluded colours ('+profile.avoid.join(', ')+')')
    if((profile.modest||day.modest))restrictions.push('long sleeves and full length')
    else if(profile.long||day.long)restrictions.push('long sleeves')
    if(profile.flat||day.flat)restrictions.push('flat shoes')
    if(missing.length)failures.push({label,reason:'Needs '+missing.join(' and ')+'. Check availability and dress level.'+(restrictions.length?' Active filters include '+restrictions.join(' · ')+'.':'')})
    let ids=pool.map(x=>x.id)
    if(day.lock){
      const locked=day.lock.split('/').map(Number)
      if(!locked.every(id=>good.some(x=>x.id===id))||!ids.includes(locked[0])){
        if(!missing.length)failures.push({label,reason:'The locked outfit uses a sample or a piece outside the current filters. Review the lock.'})
        ids=[]
      }else ids=[locked[0]]
    }
    coverage.push({label,count:day.lock?(ids.length?1:0):(tops.length*bottoms.length+one.length)*shoes.length})
    candidates.push(ids)
  }
  if(!failures.length){
    for(let mask=1;mask<1<<days.length;mask++){
      const indexes=candidates.map((_,i)=>i).filter(i=>mask&(1<<i))
      const available=new Set(indexes.flatMap(i=>candidates[i])).size
      if(available<indexes.length){
        failures.push({label:'Days '+indexes.map(i=>i+1).join(' + '),reason:'These days share '+available+(available===1?' eligible top or one-piece.':' eligible tops or one-pieces.')+' Each day needs a different one. Check locks or make another piece available.'})
        break
      }
    }
  }
  return {owned:owned.length,coverage,failures}
}
function restoreOptions(items,days,profile){
  if(!wardrobeCheck(items,days,profile).failures.length)return []
  return items.filter(x=>x.id>=9&&!x.available).filter(x=>{
    const trial=items.map(y=>x===y?{...y,available:true}:y)
    return !wardrobeCheck(trial,days,profile).failures.length
  })
}
if(typeof module!=='undefined')module.exports={wardrobeCheck,restoreOptions}

function insightLink(look,day){
  const label=look?(day.palette||'Balanced')+' · '+colourPlan(look,day.palette).title:'Check wardrobe gaps'
  return `<button id="insights"><span>Style insights<span class="sub">${esc(label)}</span></span><span class="dots">${look?[...new Set(look.map(x=>x.color))].map(swatch).join(''):''}</span>→</button>`
}
function openInsights(section='palette'){
  const day=current(),index=data.index,look=result.looks[index]
  modal('Style insights',`<div class="tripTabs">${[['palette','Colours'],['closet','Wardrobe'],['taste','Your taste']].map(([key,title])=>`<button data-panel="${key}" aria-pressed="${section===key}">${title}</button>`).join('')}</div><div id="analysisBody"></div>`)
  const body=$('analysisBody')
  for(const b of $('inside').querySelectorAll('[data-panel]'))b.onclick=()=>openInsights(b.dataset.panel)
  if(section==='closet'){
    const report=wardrobeCheck(items,days,data.profile)
    const restore=restoreOptions(items,days,data.profile)
    body.innerHTML=`<small>Your wardrobe · ${report.owned} pieces</small>
      <h3>${!report.owned?'Start with your clothes':report.failures.length?'What’s holding up the plan?':'You can cover every day'}</h3>
      <p>Samples excluded. Counts show eligible outfits per day before reserving tops for other days.</p>
      ${report.coverage.map((x,i)=>`<div class="entry line"><span>${esc(x.label)}<span class="sub">${levels[days[i].level]} or dressier${days[i].lock?' · Locked':''}</span></span><b>${x.count} ${x.count===1?'look':'looks'}</b></div>`).join('')}
      ${report.failures.map(x=>'<div class="recap"><b>'+esc(x.label)+'</b><p>'+esc(x.reason)+'</p></div>').join('')}
      ${restore.length?'<h4>One change can complete the plan</h4><p>Only mark a piece available if it is ready to wear.</p>':''}
      ${restore.map(x=>`<button class="dayTile" data-restore="${x.id}">${pic(x)}<span>${esc(x.name)}</span>Make available</button>`).join('')}
      <button class="primary" id="edit">Review wardrobe</button>`
    for(const b of body.querySelectorAll('[data-restore]'))b.onclick=()=>{
      items.find(x=>x.id===+b.dataset.restore).available=true
      data.previous=''
      days.forEach(d=>delete d.preferred)
      render()
      openInsights('closet')
    }
    return
  }
  if(section==='taste'){
    const signals=learnTaste(data.ratings,day.event)
    const count=data.ratings.filter(r=>r.event===day.event).length
    body.innerHTML=`<small>${esc(day.event)} · ${count} rated looks</small>
      <h3>${signals.length?'Patterns in your ratings':'Still learning your taste'}</h3>
      <p>Rate different looks for the same occasion. A pattern needs at least two ratings. Each vote covers the whole look, so individual details are estimates.</p>
      ${signals.slice(0,8).map(s=>`<div class="entry line"><span><b>${esc(s.value)} · ${esc(s.kind)}</b><span class="sub">${s.count} ratings · ${s.field}</span></span><span>${s.weight>0?'Favour':'Deprioritise'}</span></div>`).join('')}
      <p>Only the latest 30 outfit ratings are kept on this device. Clear them in the style coach.</p><button class="outline" id="goCoach">Open style coach</button>`
    $('goCoach').onclick=openCoach
    return
  }
  if(!look){
    body.innerHTML='<p>Resolve the outfit conflict before comparing colours.</p><button class="outline" id="gapLink">Check wardrobe</button>'
    $('gapLink').onclick=()=>openInsights('closet')
    return
  }
  body.innerHTML=`<small>Day ${index+1} · ${esc(day.event)}</small>
    <div class="line"><h3>Choose a palette</h3><button id="exploreColours" class="text">Personal colours →</button></div>
    <div class="tripTabs">${['Balanced','Tonal','Contrast'].map(k=>`<button data-mode="${k}">${k}</button>`).join('')}</div>
    <section id="palettePreview" aria-live="polite"></section>
    <button class="primary" id="usePalette">Apply to Day ${index+1}</button>`
  $('exploreColours').onclick=openColours
  function preview(mode){
    for(const b of body.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
    const trial=days.map((d,i)=>i===index?{...d,palette:mode,preferred:''}:{...d,preferred:ids(result.looks[i])})
    const pick=planWithDNA(items,trial,0,index,'',data.profile,data.ratings).looks[index]
    const colors=[...new Set(pick.map(x=>x.color))]
    const analysis=colourPlan(pick,mode),fit=coordination(pick)
    const goal={Balanced:'Balance colour, fit and personal preferences.',Tonal:'Favour related shades with smaller light and dark differences.',Contrast:'Favour a bigger difference between light and dark pieces.'}
    $('palettePreview').innerHTML=`<p>${goal[mode]}</p><div class="paletteCard"><div class="row">${pick.map(pic).join('')}</div>
      <div class="paintStrip">${colors.map(c=>'<span style="background:'+palette[c]+'"></span>').join('')}</div>
      <small>${colors.map(esc).join(' · ')}</small>
      <h3>${analysis.title}</h3><p>${esc(analysis.note)}</p>
      ${fit.shape?'<p>A tailored piece balances a relaxed fit.</p>':''}
      ${fit.style?'<p>Two or more pieces share a style.</p>':''}
      <b>${pick.map(x=>esc(x.name)).join(' · ')}</b>
      <span class="sub">${pick.some(x=>x.id<9)?'Includes samples':'From your wardrobe'}</span></div>
      <p>${day.lock?'Unlock this outfit in the planner to change it.':ids(pick)===ids(look)?'Your current look is still the best available match for these settings.':'Preview only. Other days keep their outfits.'}</p>`
    $('usePalette').disabled=!!day.lock
    $('usePalette').onclick=()=>{
      if(day.lock)return
      days.forEach((d,i)=>{if(i!==index)d.preferred=ids(result.looks[i])})
      delete day.preferred
      day.palette=mode
      data.previous=''
      data.focus=index
      $('modal').close()
      render()
      note(mode+' palette applied')
    }
  }
  for(const b of body.querySelectorAll('[data-mode]'))b.onclick=()=>preview(b.dataset.mode)
  preview(day.palette||'Balanced')
}
