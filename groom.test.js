const assert=require('node:assert/strict')
const {groomingIdeas,groomingFields,selectedGroom}=require('./groom')
const {guestGuide}=require('./trip')
let n=0
function check(p,keys){
  if(keys.length){
    const [k,...rest]=keys
    for(const choice of groomingFields[k].slice(1))check({...p,[k]:choice},rest)
    return
  }
  for(const event of ['Wedding','Work','Everyday','Dinner']){
    const day={event,weather:'Rain',level:2}
    const options=groomingIdeas(p,day)
    assert.ok(options.length>=2)
    for(const idea of options){
      assert.ok(idea.minutes<=parseInt(p.time))
      assert.ok(!idea.steps.join(' ').includes('undefined'))
      assert.match(idea.steps.join(' '),/umbrella/)
      if(p.length==='Buzzed or shaved')assert.equal(idea.tool,'')
      if(p.finish==='Under a covering')assert.equal(idea.finish,p.finish)
      if(p.facial==='Skip')assert.ok(!idea.brief.includes('Facial hair'))
    }
    assert.equal(selectedGroom({...day,groom:{...p,choice:options[1].name}}).name,options[1].name)
    n++
  }
}
check({},Object.keys(groomingFields))
const day={event:'Dinner',weather:'Hot',level:2}
const p={length:'Long',texture:'Coily',time:'10 minutes',finish:'Off my face',facial:'Beard'}
const best=groomingIdeas(p,day)[0]
assert.match(best.steps.join(' '),/roots/)
assert.match(best.steps.join(' '),/beard/)
assert.equal(guestGuide([day],'Party',''),guestGuide([{...day,groom:p}],'Party',''))
assert.equal(selectedGroom(day),null)
console.log(n+' grooming combinations and guest-guide isolation passed')
