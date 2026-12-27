// A single outfit vote cannot identify a favourite pair. Count distinct
// combinations within one occasion, with no transfer to other occasions.
function styleMemory(ratings,event,comfort=[]){
  const pairs=new Map(),seen=new Set()
  const feelings=new Map(comfort.filter(x=>x.event===event).map(x=>[x.id,x.vote]))
  for(const row of ratings){
    if(row.event!==event)continue
    const ids=[...new Set(row.parts.map(x=>x.id))].sort((a,b)=>a-b)
    const key=ids.join('/')
    if(seen.has(key))continue
    seen.add(key)
    for(let i=0;i<ids.length;i++)for(let k=i+1;k<ids.length;k++){
      const a=ids[i],b=ids[k],key=a+'/'+b
      const pair=pairs.get(key)||{a,b,yes:0,no:0}
      if(row.vote>0)pair.yes++
      else pair.no++
      pairs.set(key,pair)
    }
  }
  for(const [key,p] of pairs){
    if(Math.abs(p.yes-p.no)<2)pairs.delete(key)
    else p.weight=(p.yes-p.no)/(p.yes+p.no+2)
  }
  function score(look){
    let total=0
    for(let i=0;i<look.length;i++){
      const a=look[i].id,vote=feelings.get(a)
      if(vote)total+=vote>0 ? .75 : -2
      if(pairs.size)for(let k=i+1;k<look.length;k++){
        const b=look[k].id
        total+=pairs.get(a<b?a+'/'+b:b+'/'+a)?.weight||0
      }
    }
    return total
  }
  return {pairs:[...pairs.values()],feelings,score:pairs.size||feelings.size?score:()=>0}
}
if(typeof module!=='undefined')module.exports=styleMemory

function memoryReasons(look,day){
  if(data.memoryOff)return ''
  const model=styleMemory(data.ratings,day.event,data.comfort)
  const matches=model.pairs.filter(p=>look.some(x=>x.id===p.a)&&look.some(x=>x.id===p.b))
  const name=id=>itemLabel(look.find(x=>x.id===id))
  return look.filter(x=>model.feelings.has(x.id)).map(x=>'<p><b>'+(model.feelings.get(x.id)>0?'Comfortable':'Uncomfortable')+'</b> · '+itemLabel(x)+'</p>').join('')+
    matches.map(p=>'<p><b>'+(p.weight>0?'Favour':'Deprioritise')+'</b> · '+name(p.a)+' + '+name(p.b)+'</p>').join('')
}
function openMemory(){
  const day=current(),event=day.event,index=data.index,look=result.looks[index]||[]
  const name=id=>itemLabel(items.find(x=>x.id===id)||{id,name:'—'})
  const match=ratingKey(look,day)
  const label=vote=>vote>0?'Comfortable':'Uncomfortable'
  let comfort=[...(data.comfort||[])],ratings=[...data.ratings],off=!!data.memoryOff
  modal('Style memory','<section id="memory"></section>')
  function paint(){
    const model=styleMemory(ratings,event,comfort)
    const rows=ratings.filter(r=>r.event===event)
    const vote=rows.find(r=>r.key===match)?.vote
    const active=look.map(x=>x.id)
    const signal=learnTaste(ratings,event).filter(s=>look.some(x=>x.kind===s.kind&&x[s.field]===s.value))
    const past=comfort.filter(x=>!active.includes(x.id)||x.event!==event)
    const body=$('memory')
    body.innerHTML=`<div class="memoryHero"><small>${esc(event)}</small>
      <h3>Why this look?</h3>
      ${look.length?'<div>'+look.map(itemLabel).join(' · ')+'</div><p>'+esc(levels[day.level])+'<span> or dressier</span></p>':'<p>No complete match</p>'}
      ${look.length?preference(look,data.profile||{}).reasons.map(r=>'<div>'+esc(r)+'</div>').join(''):''}
      ${day.lock?'<strong>Locked</strong> · ':''}
      ${vote?'<b>'+(vote>0?'Yes':'Not for me')+'</b>':''}
      ${signal.map(s=>'<div><span>'+(s.weight>0?'Favour':'Deprioritise')+'</span> · '+esc(s.kind)+' · '+esc(s.value)+'</div>').join('')}
      </div>
      <label class="careTask"><input type="checkbox" id="memoryActive" ${off?'':'checked'}>Use comfort and pairings</label>
      <span class="sub">Occasion ratings, filters and locks still apply.</span>
      <h3>Comfort</h3><span class="sub">Tap again to forget. Changes apply to this occasion only.</span>
      ${look.map(x=>`<div class="memoryPiece">${pic(x)}<div>${itemLabel(x)}<div class="memoryVotes">
        ${[1,-1].map(v=>`<button data-feel="${x.id}" data-value="${v}" aria-pressed="${model.feelings.get(x.id)===v}">${label(v)}</button>`).join('')}
        </div></div></div>`).join('')}
      ${past.length?'<details><summary>Other comfort notes</summary>'+past.map((x,i)=>'<div class="line"><span>'+name(x.id)+' · '+esc(x.event)+' · '+label(x.vote)+'</span><button class="text" data-removefeel="'+i+'">Remove</button></div>').join('')+'</details>':''}
      <h3>Learned pairings</h3>
      ${model.pairs.map(p=>`<div class="memoryPair"><b>${name(p.a)} + ${name(p.b)}</b>
        ${active.includes(p.a)&&active.includes(p.b)?'<span class="dnaMatch">In this look</span>':''}
        <div><span>${p.weight>0?'Favour':'Deprioritise'}</span> · ${p.yes} <span>Yes</span> · ${p.no} <span>Not for me</span></div></div>`).join('')||'<p>Rate two different looks with the same pair to start.</p>'}
      <details id="memoryList"><summary><span>Outfit ratings</span> · ${esc(event)} (${rows.length})</summary>
        ${rows.map((r,i)=>'<div class="line"><div><strong>'+(r.vote>0?'Yes':'Not for me')+'</strong><div>'+r.parts.map(x=>name(x.id)).join(' · ')+'</div></div><button class="text" data-dropvote="'+i+'">Remove</button></div>').join('')}
      </details>
      <div id="memoryPreview" aria-live="polite"></div>
      <button class="primary" id="saveMemory">Save changes</button><button class="text" id="cancelMemory">Cancel</button>`
    function preview(){
      const trial=planLooks(items,days,0,index,'',data.profile,ratings,data.dnaOff?[]:styleDNA(ratings,saved,data.worn).signals,null,null,off?null:comfort).looks[index]
      $('memoryPreview').innerHTML='<small>After saving</small><div>'+(trial?trial.map(itemLabel).join(' · '):'No complete match')+'</div>'
    }
    preview()
    $('memoryActive').onchange=e=>{off=!e.target.checked;preview()}
    for(const b of body.querySelectorAll('[data-feel]'))b.onclick=()=>{
      const id=+b.dataset.feel,vote=+b.dataset.value
      comfort=comfort.filter(x=>x.id!==id||x.event!==event)
      if(model.feelings.get(id)!==vote)comfort.unshift({event,id,vote})
      paint()
      body.querySelector('[data-feel="'+id+'"][data-value="'+vote+'"]').focus({preventScroll:true})
    }
    for(const b of body.querySelectorAll('[data-dropvote]'))b.onclick=()=>{
      ratings=ratings.filter(r=>r!==rows[+b.dataset.dropvote])
      paint()
      $('memoryList').open=true
    }
    for(const b of body.querySelectorAll('[data-removefeel]'))b.onclick=()=>{
      comfort=comfort.filter(x=>x!==past[+b.dataset.removefeel])
      paint()
      body.querySelector('.memoryPiece + details:not(#memoryList)')?.setAttribute('open','')
    }
    $('cancelMemory').onclick=()=>$('modal').close()
    $('saveMemory').onclick=()=>{
      Object.assign(data,{comfort,ratings,memoryOff:off,previous:'',focus:index})
      $('modal').close()
      render()
      $('styleMemory')?.focus({preventScroll:true})
    }
  }
  paint()
}
