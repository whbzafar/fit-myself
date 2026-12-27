// Each top or one-piece is worn once. Separates and shoes can be reused.
function planLooks(items, days, offset = 0, focus = 0, previous = '') {
  const usable = items.filter(x => x.available)
  const options = days.map(day => {
    const eligible = usable.filter(x => x.level >= day.level &&
      (!day.flat || x.kind !== 'Shoes' || x.flat) &&
      (!day.long || !['Top','One-piece'].includes(x.kind) || x.long))
    const looks = []
    for (const top of eligible.filter(x => ['Top','One-piece'].includes(x.kind))) {
      const bottoms = top.kind === 'Top' ? eligible.filter(x => x.kind === 'Bottom') : [null]
      for (const bottom of bottoms) for (const shoe of eligible.filter(x => x.kind === 'Shoes')) {
        const look = [top, bottom, shoe].filter(Boolean)
        if (day.lock && day.lock !== look.map(x => x.id).join('/')) continue
        const colours = new Set(look.filter(x => !['Ink','Ivory','Sand','Black','Brown'].includes(x.color)).map(x => x.color))
        const excess = look.reduce((s,x) => s + x.level - day.level,0)
        looks.push({look,score: excess/ look.length + Math.max(0,colours.size-1)*1.5})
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
