const assert=require('node:assert/strict')
const solve=require('./planner')
const kit=require('./occasions')
const {guestGuide}=require('./trip')
const day={event:'Work',level:2,lock:''}
const ask=(q,d=day)=>solve.coachRequest(q,d).next
for(const name of Object.keys(kit.catalog)){
  const d=ask(name)
  assert.equal(d.special,name)
  assert.equal(d.event,kit.catalog[name][0])
  assert.equal(d.level,kit.catalog[name][1])
  assert.equal(d.modest,undefined)
  assert.equal(d.traditional,undefined)
  assert.ok(kit.tips(d).length)
}
const wedding=ask('a rainy traditional garden Mehndi')
assert.equal(wedding.weather,'Rain')
assert.equal(wedding.venue,'Garden')
assert.equal(wedding.special,'Mehndi')
assert.equal(wedding.traditional,true)
const formal=ask('make it formal',wedding)
assert.equal(formal.level,3)
assert.equal(ask('another look',formal).special,'Mehndi')
assert.equal(ask('another look',formal).level,3)
assert.equal(ask('work',formal).special,undefined)
assert.equal(ask('نکاح مسجد').venue,'Place of worship')
assert.equal(ask('दिवाली').special,'Diwali')
assert.equal(ask('عيد').special,'Eid')
const shoes={id:12,available:true,kind:'Shoes',level:2,color:'Ink'}
const top={id:10,available:true,kind:'One-piece',level:2,color:'Ink',style:'Classic'}
const pool=[top,{...top,id:11,style:'Traditional'},shoes,{...shoes,id:13,flat:true}]
const selected=solve(pool,[{...day,traditional:true,venue:'Garden'},{...day}]).looks
assert.equal(selected[0][0].id,11)
assert.equal(selected[1][0].id,10)
assert.equal(selected[0][1].id,13)
assert.equal(solve(pool,[{...day,modest:true}]).looks.length,0)
assert.equal(solve(pool,[{...day,traditional:true}],0,0,'',{avoid:['Ink']}).looks.length,0)
assert.doesNotMatch(guestGuide([wedding]),/Mehndi|Garden|traditional/i)
assert.match(guestGuide([wedding],'','','',true),/Mehndi · Garden/)
console.log('All event aliases, follow-ups, multilingual prompts, venue scoring, coverage and guest consent passed')
