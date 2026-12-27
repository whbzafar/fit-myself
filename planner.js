const occasionKit=typeof module==='undefined'?occasions:require('./occasions')
function replacements(items,looks,index,slot,day,profile={}){
  if(day.lock)return []
  const old=looks[index][slot]
  const reserved=new Set(looks.map(look=>look[0].id))
  return items.filter(x=>x.kind===old.kind&&x.id!==old.id&&!reserved.has(x.id))
    .map(garment).filter(x=>eligiblePiece(x,day,profile))
    .sort((a,b)=>Number(a.id<9)-Number(b.id<9)||a.name.localeCompare(b.name))
}
function eligiblePiece(x,day,profile={}){
  return x.available&&!profile.avoid?.includes(x.color)&&x.level>=day.level&&
    (!(day.flat||profile.flat)||x.kind!=='Shoes'||x.flat)&&
    (!(day.long||day.modest||profile.long||profile.modest)||!['Top','One-piece'].includes(x.kind)||x.long)&&
    (!(profile.modest||day.modest)||!['Bottom','One-piece'].includes(x.kind)||x.full)
}

// Local recommendations use the nearest rated outfits for this occasion.
function ratingKey(look,day){
  return day.event+'|'+look.map(x=>x.id).join('/')
}
function feedbackScore(look,day,ratings=[]){
  const key=ratingKey(look,day)
  const neighbours=[]
  for(const r of ratings){
    if(r.key===key)return r.vote*3
    if(r.event!==day.event)continue
    let similarity=0
    for(const x of look){
      const old=r.parts.find(y=>y.kind===x.kind)
      if(!old)continue
      similarity+=old.id===x.id?1:(old.color===x.color ? 0.45:0)+(old.style && old.style!=='Unspecified' && old.style===x.style ? 0.35:0)
    }
    similarity/=Math.max(look.length,r.parts.length)
    if(similarity>.15)neighbours.push({similarity,vote:r.vote})
  }
  const nearest=neighbours.sort((a,b)=>b.similarity-a.similarity).slice(0,3)
  return nearest.reduce((sum,n)=>sum+n.vote*n.similarity**2,0)/Math.max(1,nearest.length)
}
function weatherScore(look,weather){
  let bonus=0
  for(const x of look){
    if(weather==='Hot'){
      if(['Cotton','Linen'].includes(x.fabric))bonus+=.8
      if(x.fit==='Relaxed')bonus+=.35
      if(x.fabric==='Wool')bonus-=1
    }
    if(weather==='Cold'){
      if(x.long)bonus+=.5
      if(x.full)bonus+=.3
      if(x.fabric==='Wool')bonus+=1
    }
    if(weather==='Rain'){
      if(x.kind==='Shoes'&&x.flat)bonus+=.6
      if(x.kind!=='Top'&&['Black','Ink','Brown'].includes(x.color))bonus+=.45
    }
  }
  return bonus
}
const weatherTips={
 Hot:'Choose breathable layers and check the fabric weight before heading out.',
 Cold:'Add a warm outer layer that fits comfortably over the outfit.',
 Rain:'Pack an umbrella and check the grip and water resistance of your shoes.',
 Mild:'Keep a light layer handy for cooler indoor spaces.'
}
const prepTips={
 Work:'Check the workplace dress code, steam visible creases and pack your essentials.',
 Dinner:'Check the venue dress code and choose a layer for the trip home.',
 Wedding:'Read the invitation for dress code and reserved colours. Check the venue surface and try sitting in the full outfit.',
 Everyday:'Check your walking plans and make sure you can move comfortably.'
}
function coachRequest(message,day){
  const q=message.toLowerCase()
  const next={...day}
  let known=false
  const match=(re,props)=>{if(re.test(q)){Object.assign(next,props);known=true}}
  match(/\b(work|office|meeting|interview)\b/,{event:'Work',level:2})
  match(/\b(dinner|date|restaurant)\b/,{event:'Dinner',level:2})
  match(/\b(wedding|shaadi|nikah|reception)\b/,{event:'Wedding',level:3})
  match(/\b(everyday|errands|campus)\b/,{event:'Everyday',level:1})
  const general=known
  if(occasionKit.parse(q,next,general))known=true
  if(next.special&&next.special===day.special&&!/\b(smart|formal|casual|dressy)\b/.test(q))next.level=day.level
  match(/\b(hot|heat|warm|summer|humid)\b/,{weather:'Hot'})
  match(/\b(cold|chilly|winter|freezing)\b/,{weather:'Cold'})
  match(/\b(rain|rainy|raining|wet|showers)\b/,{weather:'Rain'})
  match(/\bmild\b/,{weather:'Mild'})
  match(/\b(flats?|no heels|walking)\b/,{flat:true})
  match(/\blong sleeves?\b/,{long:true})
  match(/\b(any shoes|allow heels)\b/,{flat:false})
  match(/\b(any sleeves?|allow short sleeves?)\b/,{long:false})
  const temp=q.match(/(-?\d{1,3})\s*°?\s*([cf])\b/)
  if(temp && !/\b(rain|rainy|raining|wet|showers)\b/.test(q)){
    const c=temp[2]==='c'?Number(temp[1]):(Number(temp[1])-32)*5/9
    next.weather=c<13?'Cold':c>=26?'Hot':'Mild'
    known=true
  }
  const another=/\b(another|different|alternative|swap|change it)\b/.test(q)
  const prep=/\b(prepare|prep|checklist|pack|bring|ready)\b/.test(q)
  const explain=/\b(why|explain|colours?|colors?|match|wear|outfit|style|suggest)\b/.test(q)
  return {next,another,prep,known:known||another||prep||explain}
}
function occasionStyle(look,event){
  const first=look[0],shoe=look[look.length-1]
  const accent=look.find(x=>['Wine','Rose','Olive','Sky','Blue'].includes(x.color))
  const tailored=look.find(x=>x.fit==='Tailored')
  const relaxed=look.find(x=>x.fit==='Relaxed')
  const formal=look.find(x=>x.style==='Formal'||x.style==='Traditional')
  const dark=look.find(x=>['Black','Ink','Wine'].includes(x.color))
  switch(event){
    case 'Work':
      return {bonus:(tailored ? 0.42:0)+(shoe.flat ? 0.18:0),
        advice:tailored?'Build the work look around '+tailored.name+' for structure. Keep accessories simple.':
        'For work, keep the focus on '+first.name+' with one understated accessory.'}
    case 'Dinner':
      return {bonus:(dark ? 0.28:0)+(shoe.level===3 ? 0.55:0)+(accent ? 0.18:0),
        advice:shoe.level===3?'Finish with '+shoe.name+' for a dressier dinner look. Keep accessories simple.':
        'Let '+(accent||first).name+' be the focal point. Repeat the colour in a small accessory.'}
    case 'Wedding':
      return {bonus:formal ? 0.25:0,advice:'Check the invitation before wearing '+(formal||first).name+
        '. Confirm any colours reserved for the couple and the expected level of formality.'}
    case 'Everyday':
      return {bonus:(relaxed ? 0.28:0)+(shoe.flat ? 0.25:0),
        advice:relaxed?'Start with '+relaxed.name+' for room to move. Balance the relaxed fit with a neater layer.':
        'Take a short walk in '+shoe.name+' to check comfort before a long day out.'}
    default:return {bonus:0,advice:''}
  }
}
// Each top or one-piece is worn once. Separates and shoes can be reused.
const sampleTags = [
  ['Classic','Regular','Cotton'],['Classic','Tailored','Cotton'],['Casual','Relaxed','Cotton'],
  ['Minimal','Relaxed','Linen'],['Classic','Tailored','Wool'],['Streetwear','Regular','Denim'],
  ['Classic'],['Formal'],['Streetwear']
]
function garment(x) {
  if(!Number.isInteger(x.id) || !sampleTags[x.id]) return x
  const [style,fit,fabric]=sampleTags[x.id]
  return {...x,style,fit,fabric,full:x.kind==='Bottom'}
}
function preference(look,p) {
  let bonus=0
  const reasons=new Set()
  const add=(weight,label)=>{bonus+=weight; reasons.add(label)}
  for(const x of look){
    if(p.love?.includes(x.color)) add(4,x.color+' favourite')
    if(p.style && p.style===x.style) add(2,x.style+' style')
    if(p.traditional && x.style==='Traditional') add(3,'Traditional piece')
    if(p.fit && x.fit===p.fit) add(1.5,x.fit+' fit')
    if(p.fabric && x.fabric===p.fabric) add(1.5,x.fabric)
    if(p.life==='Student' && x.level===1) add(.55,'Casual for campus')
    if(p.life==='Professional' && x.level===2) add(.55,'Smart for work')
    if(p.life==='Traveller' && (x.fit==='Relaxed'||x.flat)) add(.55,'Travel comfort')
    if(p.life==='Active' && (x.style==='Streetwear'||x.fit==='Relaxed')) add(.55,'Easy movement')
    if(p.goal==='Look polished' && x.level===3) add(.85,'Dressier finish')
    if(p.goal==='Explore colour' && ['Rose','Olive','Wine','Sky','Blue'].includes(x.color)) add(.85,'Colour accent')
  }
  if(p.goal==='Keep it simple' && new Set(look.map(x=>x.color)).size<=2) add(1,'Simple palette')
  if(p.modest) reasons.add('Long sleeves & full length')
  else if(p.long) reasons.add('Long sleeves')
  if(p.flat) reasons.add('Flat shoes')
  return {bonus,reasons:[...reasons]}
}
// Palette suggestions are style preferences, never eligibility rules.
const toneGroups={Ink:'blue',Blue:'blue',Sky:'blue',Wine:'red',Rose:'red',Olive:'green',Sand:'earth',Brown:'earth',Black:'neutral',Ivory:'neutral'}
const toneLight={Ink:2,Blue:5,Sky:8,Wine:3,Rose:7,Olive:5,Sand:7,Brown:3,Black:1,Ivory:9}
function colourPlan(look,mode='Balanced'){
  const colours=[...new Set(look.map(x=>x.color).filter(c=>Object.hasOwn(toneLight,c)))]
  if(!colours.length)return {bonus:0,title:'Open palette',note:'Add colour tags to compare combinations.'}
  const family=new Set(colours.map(c=>toneGroups[c]).filter(c=>c!=='neutral'))
  const accents=colours.filter(c=>['Sky','Blue','Wine','Rose','Olive'].includes(c))
  const ordered=colours.sort((a,b)=>toneLight[a]-toneLight[b])
  const low=ordered[0],high=ordered.at(-1),range=toneLight[high]-toneLight[low]
  const tonal=family.size<=1
  let title,note
  if(colours.length===1){
    title='One colour'
    note='Vary the textures to give the '+low+' pieces definition.'
  }else if(range>=5){
    title='Light and dark'
    note=high+' stands out against '+low+'. Repeat either shade in a small accessory.'
  }else if(tonal){
    title='Tonal layers'
    note=low+' and '+high+' sit close together. Use a different texture to separate the layers.'
  }else if(accents.length===1){
    title='One accent'
    note='Let '+accents[0]+' draw the eye and keep accessories neutral.'
  }else{
    title='Colour pairing'
    note='Echo '+low+' or '+high+' in an accessory instead of adding another shade.'
  }
  let bonus=tonal ? 0.22:accents.length<=1 ? 0.12:family.size>2?-.65:-.08
  if(mode==='Tonal')bonus+=(tonal?1.3:0)+(8-range)*.16
  if(mode==='Contrast')bonus+=range*.29
  return {title,note,bonus}
}
// Learn category-specific affinities from at least two rated combinations.
// One vote contributes at most once per attribute, with recent votes weighted more.
function learnTaste(ratings,event){
  const counts=new Map()
  const history=ratings.filter(r=>r.event===event).slice(0,30)
  const features=x=>['color','style','fit','fabric'].filter(k=>x[k]&&x[k]!=='Unspecified').map(k=>[x.kind,k,x[k]].join('|'))
  history.forEach((r,i)=>{
    const weight=1/(1+i/10)
    for(const key of new Set(r.parts.flatMap(features))){
      const entry=counts.get(key)||{count:0,sum:0,weight:0}
      entry.sum+=r.vote*weight
      entry.weight+=weight
      entry.count++
      counts.set(key,entry)
    }
  })
  const signals=[]
  for(const [key,e] of counts){
    if(e.count<2||Math.abs(e.sum/e.weight)<.35)continue
    const [kind,field,value]=key.split('|')
    signals.push({kind,field,value,count:e.count,weight:e.sum/(e.weight+2)})
  }
  return signals.sort((a,b)=>Math.abs(b.weight)-Math.abs(a.weight))
}
function tasteBonus(look,signals){
  const total=signals.reduce((sum,s)=>sum+(look.some(x=>x.kind===s.kind&&x[s.field]===s.value)?s.weight:0),0)
  return Math.max(-1.4,Math.min(1.4,total*.65))
}
function coordination(look){
  const [top,bottom]=look
  const spread=Math.max(...look.map(x=>x.level))-Math.min(...look.map(x=>x.level))
  const style=top.style && top.style!=='Unspecified' && look.slice(1).some(x=>x.style===top.style)
  const shape=bottom.kind==='Bottom'&&[top.fit,bottom.fit].includes('Relaxed')&&[top.fit,bottom.fit].includes('Tailored')
  return {bonus:(style ? 0.18:0)+(shape ? 0.15:0)-(spread>1 ? 0.32:0),style,shape}
}
function planLooks(items,days,offset=0,focus=0,previous='',profile={},ratings=[],dna=[],accept=null,extraScore=null,comfort=null){
  const usable=items.filter(x=>x.available&&!profile.avoid?.includes(x.color)).map(garment)
  const cache=new Map()
  const compare=(a,b)=>a.miss-b.miss||a.samples-b.samples||a.score-b.score
  const options=days.map((day,i)=>{
    const cycling=!!(offset||(i===focus&&previous))
    const signature=JSON.stringify([day.event,day.level,day.weather,day.flat,day.long,day.lock,day.preferred,day.palette,day.special,day.venue,day.modest,day.traditional])
    if(!cycling&&cache.has(signature))return cache.get(signature)
    const eligible=usable.filter(x=>eligiblePiece(x,day,profile))
    const bottoms=eligible.filter(x=>x.kind==='Bottom')
    const shoes=eligible.filter(x=>x.kind==='Shoes')
    const memory=comfort&&(typeof module==='undefined'?styleMemory:require('./adaptive'))(ratings,day.event,comfort)
    const signals=learnTaste(ratings,day.event)
    const transfer=dna.filter(t=>[...t.events].some(event=>event!==day.event))
    const looks=[],bestByTop=new Map()
    for(const top of eligible.filter(x=>['Top','One-piece'].includes(x.kind))){
      for(const bottom of top.kind==='Top'?bottoms:[null])for(const shoe of shoes){
        const look=bottom?[top,bottom,shoe]:[top,shoe]
        if(accept&&!accept(look))continue
        const key=look.map(x=>x.id).join('/')
        if(day.lock&&day.lock!==key)continue
        const excess=look.reduce((s,x)=>s+x.level-day.level,0)/look.length
        const score=excess-(memory?memory.score(look):0)-occasionKit.score(look,day)-preference(look,profile).bonus-occasionStyle(look,day.event).bonus-
          weatherScore(look,day.weather)-(extraScore?extraScore(look):0)-feedbackScore(look,day,ratings)-
          colourPlan(look,day.palette).bonus-coordination(look).bonus-tasteBonus(look,signals)-.45*tasteBonus(look,transfer)
        const option={look,key,score,samples:look.filter(x=>x.id<9).length,miss:day.preferred&&day.preferred!==key?1:0}
        if(cycling)looks.push(option)
        else if(!bestByTop.has(top.id)||compare(option,bestByTop.get(top.id))<0)bestByTop.set(top.id,option)
      }
    }
    if(!cycling)for(const choice of bestByTop.values())looks.push(choice)
    looks.sort(compare)
    const from=i===focus&&previous?looks.findIndex(c=>c.key===previous)+1:offset
    const seen=new Set(),shortlist=[]
    // At most N-1 other days can reserve tops. Only N distinct tops are needed.
    for(let j=0;j<looks.length&&shortlist.length<days.length;j++){
      const candidate=looks[(j+from)%looks.length]
      const id=candidate.look[0].id
      if(seen.has(id))continue
      seen.add(id)
      shortlist.push({...candidate,cycle:i===focus&&(previous||offset)?j:0})
    }
    if(!cycling)cache.set(signature,shortlist)
    return shortlist
  })
  const selected=[],taken=new Set()
  let best
  function visit(i,cycle,miss,samples,score){
    if(i===days.length){
      const rank=[cycle,miss,samples,score]
      const diff=best?rank.findIndex((v,k)=>v!==best.rank[k]):-1
      if(!best||diff>=0&&rank[diff]<best.rank[diff])best={rank,looks:selected.slice()}
      return
    }
    for(const c of options[i]){
      const id=c.look[0].id
      if(taken.has(id))continue
      taken.add(id)
      selected[i]=c.look
      visit(i+1,cycle+c.cycle,miss+c.miss,samples+c.samples,score+c.score)
      taken.delete(id)
    }
  }
  visit(0,0,0,0,0)
  return best?{looks:best.looks}:{looks:[],conflict:options.findIndex(o=>!o.length)}
}

if(typeof module!=='undefined') module.exports=Object.assign(planLooks,{replacements,coachRequest,weatherScore,feedbackScore,ratingKey,colourPlan,learnTaste,tasteBonus,coordination,eligiblePiece})
