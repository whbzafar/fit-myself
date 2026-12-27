const styles=['Classic','Casual','Minimal','Streetwear','Traditional','Formal']
const fits=['Relaxed','Regular','Tailored']
const fabrics=['Cotton','Linen','Denim','Wool','Silk','Jersey','Synthetic']
const swatch=c=>'<i class="dot" style="background:'+palette[c]+'" aria-hidden="true"></i>'
function profileBar(p){
  const dots=(p?.love||[]).map(swatch).join('')
  const summary=p ? [p.style,p.fit,p.fabric].filter(Boolean).join(' · ') || 'My preferences' : 'Make it yours'
  return `<button id="personalise"><span class="spark">✧</span><span><b>${esc(summary)}</b>
    <span class="sub">${p?'Style profile · Edit preferences':'Set your style, colours and comfort'}</span></span>
    <span class="dots">${dots}</span><span aria-hidden="true">→</span></button>`
}
function dayFilter(key,label,day){
  const required=data.profile?.[key] || (key==='long' && (data.profile?.modest||day.modest))
  return `<label><input type="checkbox" id="${key}" ${required||day[key]?'checked':''} ${required?'disabled':''}>${label}${required&&!day.modest?' · Profile':''}</label>`
}
function styleNotes(look,day,p){
  const reasons=preference(look,p||{}).reasons
  if(day.flat&&!reasons.includes('Flat shoes'))reasons.push('Flat shoes')
  if(day.long&&!p?.modest&&!reasons.includes('Long sleeves'))reasons.push('Long sleeves')
  const colours=[...new Set(look.map(x=>x.color))]
  return '<div class="notes"><div class="line"><b>'+(day.special?esc(day.special):esc(day.event)+' styling')+'</b><span class="dots" aria-hidden="true">'+colours.map(swatch).join('')+'</span></div>'+
    (day.special?'':'<p>'+esc(occasionStyle(look,day.event).advice)+'</p>')+occasions.guidance(day,look,p).map(t=>'<p>'+esc(t)+'</p>').join('')+
    '<details><summary>Why this look?</summary><p>'+esc(levels[day.level])+' or dressier · '+colours.map(esc).join(' + ')+'</p>'+
    memoryReasons(look,day)+
    (reasons.length?'<p>Matches your choices · '+reasons.map(esc).join(' · ')+'</p>':'')+
    (look.some(x=>x.id<9)?'<p>Includes sample pieces. Hide samples in Wardrobe to use only your clothes.</p>':'<p>Every piece comes from your wardrobe.</p>')+
    '</details></div>'
}
function startProfile(){
  const draft=structuredClone(data.profile || {love:[],avoid:[],budget:'Spend nothing'})
  let step=0
  const labels=['Style','Colours','Comfort','Routine']
  const descriptions=['Timeless cuts','Off-duty ease','Clean lines','Bold layers','Heritage pieces','Refined tailoring']
  const combos=[['Ivory','Ink','Brown'],['Wine','Blue','Ivory'],['Sand','Ivory','Black'],['Black','Blue','Wine'],['Olive','Sand','Rose'],['Black','Ivory','Ink']]
  const chip=(key,value,label=value)=>{
    const active=Array.isArray(draft[key])?draft[key].includes(value):draft[key]===value
    return `<button type="button" data-prop="${key}" data-value="${value}" aria-pressed="${active}">${label}</button>`
  }
  const chips=(key,values)=>'<div class="chips">'+values.map(v=>chip(key,v)).join('')+'</div>'
  const colours=key=>'<div class="chips">'+Object.keys(palette).map(c=>chip(key,c,swatch(c)+c)).join('')+'</div>'
  const rule=(key,label,detail)=>`<label class="rule"><input type="checkbox" data-rule="${key}" ${draft[key]?'checked':''}><span><b>${label}</b><span class="sub">${detail}</span></span></label>`
  function panel(){
    switch(step){
      case 0:return `<h3>What feels like you?</h3><p>Pick one direction or leave it open. Tap again to clear.</p>
        <div class="grid styles">${styles.map((s,i)=>chip('style',s,
          '<span class="dots">'+combos[i].map(swatch).join('')+'</span><b>'+s+'</b><span class="sub">'+descriptions[i]+'</span>')).join('')}</div>
        ${rule('traditional','Prefer traditional pieces','Prioritise pieces you tag as Traditional.')}`
      case 1:return `<h3>Choose your palette</h3><p>Pick as many as you like. A colour can only be in one list.</p>
        <h4>Favourites · preferred</h4>${colours('love')}
        <h4>Avoid · always exclude</h4>${colours('avoid')}`
      case 2:return `<h3>Comfort first</h3><p>Fit and fabric are preferences. Tag your pieces in Wardrobe for closer matches.</p>
        <h4>Preferred fit</h4>${chips('fit',fits)}
        <h4>Preferred fabric</h4>${chips('fabric',fabrics)}
        <h4>Required on every day</h4>
        ${rule('flat','Flat shoes','Exclude heels.')}
        ${rule('long','Long sleeves','Require long sleeves on tops and one-pieces.')}
        ${rule('modest','Modest coverage','Long sleeves and full-length bottoms or one-pieces. Untagged lengths are excluded.')}`
      default:return `<h3>Your everyday life</h3><p>Choose what matters most. Your occasion and required filters always come first.</p>
        <h4>Typical routine</h4>${chips('life',['Student','Professional','Traveller','Active'])}
        <h4>Style goal</h4>${chips('goal',['Look polished','Explore colour','Keep it simple'])}
        <h4>Shopping preference</h4>${chips('budget',['Spend nothing','Open to shopping'])}
        <p class="sub">Spend nothing advises against paid purchases in Smart shopping.</p>
        <div class="recap"><b>Profile summary</b><br>${[draft.style,draft.traditional&&'Prefer traditional',draft.fit,draft.fabric,draft.life,draft.goal,draft.budget,draft.flat&&'Flat shoes',draft.long&&'Long sleeves',draft.modest&&'Modest coverage',draft.love.length&&'Prefer '+draft.love.join(', '),draft.avoid.length&&'Avoid '+draft.avoid.join(', ')].filter(Boolean).map(esc).join(' · ')||'No preferences'}</div>`
    }
  }
  function paint(){
    modal('Style profile',`<div id="wizard"><div class="steps">${labels.map((name,i)=>`<button data-step="${i}" ${i===step?'aria-current="step"':''}>${name}</button>`).join('')}</div>
      ${panel()}<div class="line controls">${step?'<button data-step="'+(step-1)+'">Back</button>':''}
      ${step<3?'<button class="primary" data-step="'+(step+1)+'">Continue →</button>':''}
      ${step===3||data.profile?'<button id="applyProfile" class="'+(step===3?'primary':'outline')+'">Save profile</button>':''}</div>
      <div class="line"><span class="sub">Only in this browser · No account</span>${data.profile?'<button class="text" id="eraseProfile">Delete profile</button>':''}</div></div>`)
    $('heading').tabIndex=-1
    $('heading').focus()
    $('wizard').onchange=e=>{if(e.target.dataset.rule)draft[e.target.dataset.rule]=e.target.checked}
    $('wizard').onclick=e=>{
      const button=e.target.closest('button')
      if(!button)return
      const {prop,value,step:next}=button.dataset
      if(next!==undefined){step=Number(next);paint();return}
      if(prop){
        if(Array.isArray(draft[prop])){
          const chosen=draft[prop].includes(value)
          for(const k of ['love','avoid'])draft[k]=draft[k].filter(v=>v!==value)
          if(!chosen)draft[prop].push(value)
        }else draft[prop]=draft[prop]===value?'':value
        if(step===3){
          const scroll=$('modal').scrollTop
          paint()
          $('wizard').querySelector('[data-value="'+value+'"]').focus({preventScroll:true})
          $('modal').scrollTop=scroll
        }else for(const b of $('wizard').querySelectorAll('[data-prop]')){
          const selected=draft[b.dataset.prop]
          b.setAttribute('aria-pressed',Array.isArray(selected)?selected.includes(b.dataset.value):selected===b.dataset.value)
        }
      }
      if(button.id==='applyProfile')finish(draft)
      if(button.id==='eraseProfile'){
        modal('Delete style profile?','<p>Remove your preferences from this browser. Your wardrobe, saved looks and individual day settings will stay.</p><button id="eraseYes" class="primary">Delete profile</button><button id="eraseNo">Cancel</button>')
        $('eraseYes').onclick=()=>finish(null)
        $('eraseNo').onclick=paint
      }
    }
  }
  function finish(p){
    days.forEach(day=>delete day.preferred)
    if(p)data.profile=p
    else delete data.profile
    data.focus=data.index
    data.previous=''
    $('modal').close()
    render()
    note(p?'Profile applied':'Profile removed')
    $('personalise').focus({preventScroll:true})
  }
  paint()
}
