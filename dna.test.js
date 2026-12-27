const assert=require('node:assert/strict')
const dna=require('./dna'),plan=require('./planner')
const piece=(id,kind,color)=>({id,kind,color,available:true,level:2})
const a=piece(10,'Top','Ink'),b=piece(11,'Top','Blue'),c=piece(12,'Bottom','Sand'),d=piece(13,'Shoes','Brown')
const pool=[a,b,c,d],day={event:'Work',level:2}
const one=[b,c,d],two=[{...b,id:14},c,d]
const vote=(parts,v,event='Dinner')=>({parts,vote:v,event})
const save=look=>({look,event:'Dinner'})
const wear={event:'Dinner',parts:one}
assert.equal(dna([vote(one,1)],[save(one)],[wear,wear]).size,1)
assert.deepEqual(dna([vote(one,1)],[save(one)],[wear,wear]).signals,[])
assert.deepEqual(dna([vote(one,-1),vote(one,1,'Work'),vote(two,1)],[save(one)],[wear]).signals,[])
const positive=dna([],[save(two)],[wear]).signals
const negative=dna([vote(one,-1),vote(two,-1)],[save(one)],[wear]).signals
assert.ok(negative.every(x=>x.weight<0))
const pick=(signals,profile={},days=[day],items=pool)=>plan(items,days,0,0,'',profile,[],signals).looks[0]?.[0].id
assert.equal(pick([]),10)
assert.equal(pick(positive),11)
assert.equal(pick(negative,{},[day],[b,a,c,d]),10)
assert.equal(pick(positive,{avoid:['Blue']}),10)
assert.equal(pick(positive,{},[{...day,lock:'10/12/13'}]),10)
assert.equal(pick(positive,{long:true}),undefined)
assert.equal(pick(positive,{},[{...day,event:'Dinner'}]),10)
console.log('DNA evidence, duplicate handling, vote precedence, cross-occasion ranking and constraints passed')
