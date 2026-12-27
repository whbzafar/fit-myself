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
function planLooks(items, days, offset = 0, focus = 0, previous = '', profile = {}) {
  const usable = items.filter(x => x.available && !profile.avoid?.includes(x.color)).map(garment)
  const options = days.map(day => {
    const eligible = usable.filter(x => x.level >= day.level &&
      (!(day.flat || profile.flat) || x.kind !== 'Shoes' || x.flat) &&
      (!(day.long || profile.long || profile.modest) || !['Top','One-piece'].includes(x.kind) || x.long) &&
      (!profile.modest || !['Bottom','One-piece'].includes(x.kind) || x.full))
    const looks = []
    for (const top of eligible.filter(x => ['Top','One-piece'].includes(x.kind))) {
      const bottoms = top.kind === 'Top' ? eligible.filter(x => x.kind === 'Bottom') : [null]
      for (const bottom of bottoms) for (const shoe of eligible.filter(x => x.kind === 'Shoes')) {
        const look = [top, bottom, shoe].filter(Boolean)
        if (day.lock && day.lock !== look.map(x => x.id).join('/')) continue
        const colours = new Set(look.filter(x => !['Ink','Ivory','Sand','Black','Brown'].includes(x.color)).map(x => x.color))
        const excess = look.reduce((s,x) => s + x.level - day.level,0)
        looks.push({look,score: look.filter(x=>x.id<9).length / look.length * 2 + excess/ look.length + Math.max(0,colours.size-1)*1.5 - preference(look,profile).bonus})
      }
    }
    return looks.sort((a,b) => a.score-b.score)
  })
  // Branch only on tops. Bottoms and shoes have no cross-day constraints.
  const selected = Array(days.length).fill(null)
  const order = [focus,...days.map((_,i)=>i).filter(i=>i!==focus)]
  function visit(depth) {
    if (depth === days.length) return true
    const i = order[depth]
    const choices = options[i], seen = new Set()
    const from = i===focus && previous ? choices.findIndex(c=>c.look.map(x=>x.id).join('/')===previous)+1 : offset
    for(let j=0; j<choices.length; j++) {
      const {look} = choices[(j+from)%choices.length]
      const id = look[0].id
      if (seen.has(id) || selected.some(other=>other && other[0].id===id)) continue
      seen.add(id)
      selected[i]=look
      if (visit(depth+1)) return true
      selected[i]=null
    }
    return false
  }
  return visit(0) ? {looks:selected} : {looks:[], conflict:options.findIndex(o=>!o.length)}
}
if(typeof module!=='undefined') module.exports=planLooks
