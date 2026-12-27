const assert=require('node:assert/strict')
const plan=require('./planner')
const {wardrobeCheck,restoreOptions}=require('./insights')
const garment=(id,kind,color,props={})=>({id,kind,color,name:color+' '+kind,available:true,level:2,...props})
const top=garment(10,'Top','Ink',{long:true,fabric:'Wool'})
const light=garment(11,'Top','Ivory',{fabric:'Linen'})
const pants=garment(12,'Bottom','Ink',{full:true})
const shoes=garment(13,'Shoes','Black',{flat:true})
const all=[top,light,pants,shoes]
const work={event:'Work',level:2}
const get=(palette,profile={})=>plan(all,[{...work,palette}],0,0,'',profile).looks[0][0].id
assert.equal(get('Tonal'),10)
assert.equal(get('Contrast'),11)
assert.equal(get('Contrast',{avoid:['Ivory']}),10)
assert.equal(get('Contrast',{modest:true}),10)
const cold={...work,weather:'Cold'}
const pair=plan(all,[work,cold]).looks
assert.equal(pair[1][0].id,10)
assert.equal(pair[0][0].id,11)
assert.equal(plan(all,[{...work,lock:'10/12/13'},cold]).looks[0][0].id,10)
assert.equal(plan(all,[work,cold,work]).looks.length,0)
assert.equal(plan([...all,{...top,id:1,color:'Wine'}],[work],0,0,'',{love:['Wine']}).looks[0][0].id,10)
assert.equal(wardrobeCheck(all,[work,work]).failures.length,0)
assert.ok(wardrobeCheck(all,[work,work,work]).failures.length)
const unavailable=[top,light,pants,{...shoes,available:false},{...shoes,id:8}]
assert.equal(wardrobeCheck(unavailable,[work]).coverage[0].count,0)
assert.deepEqual(restoreOptions(unavailable,[work]).map(x=>x.id),[13])
assert.deepEqual(restoreOptions(unavailable,[work],{avoid:['Black']}),[])
assert.equal(wardrobeCheck([garment(17,'One-piece','Rose'),shoes],[work]).coverage[0].count,1)
const votes=[1,1].map((vote,i)=>({key:'other'+i,event:'Work',parts:[{...light,id:40+i}],vote}))
assert.equal(plan.learnTaste(votes.slice(1),'Work').length,0)
assert.equal(plan.learnTaste(votes,'Dinner').length,0)
assert.ok(plan.tasteBonus([light],plan.learnTaste(votes,'Work'))>0)
assert.equal(plan(all,[work],0,0,'',{},votes).looks[0][0].id,11)
votes[0].vote=-1
assert.equal(plan.learnTaste(votes,'Work').length,0)
assert.equal(plan.coordination([{fit:'Relaxed',level:1},{kind:'Bottom',fit:'Tailored',level:2}]).shape,true)
console.log('Multi-day optimisation, colour, rating evidence, gaps and recovery passed')
