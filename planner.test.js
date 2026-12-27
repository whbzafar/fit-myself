const assert = require('node:assert/strict')
const solve = require('./planner.js')
const items = ['Top','Top','Bottom','Shoes'].map((kind,id)=>({kind,id,available:true,level:2,flat:true,long:true}))
const day={level:1}
const locked={level:2,lock:'0/2/3'}
for(let i=0;i<20;i++) {
  const result=solve(items,[day,locked],i)
  assert.deepEqual(result.looks.map(l=>l[0].id),[1,0])
}
assert.equal(solve(items,[locked,locked]).conflict,-1)
items[0].available=false
assert.equal(solve(items,[day,locked]).conflict,1)
items[3].flat=false
assert.equal(solve(items,[{...day,flat:true}]).conflict,0)
items[1].long=false
assert.equal(solve(items,[{...day,long:true}]).conflict,0)
items[1].kind='One-piece'
items[2].available=false
assert.equal(solve(items,[day]).looks[0].length,2)
assert.equal(solve(items,[{level:3}]).conflict,0)
assert.equal(solve([], [day]).conflict,0)
const closet=[
  {id:10,kind:'Top',color:'Sky',style:'Classic',long:true,fabric:'Cotton'},
  {id:11,kind:'Top',color:'Wine',style:'Traditional',fit:'Relaxed'},
  {id:12,kind:'Bottom',color:'Sand',full:true},
  {id:13,kind:'Shoes',color:'Black'},
  {id:14,kind:'Shoes',color:'Brown',flat:true}
].map(x=>({...x,level:2,available:true}))
const pick=(p,ds=[day])=>solve(closet,ds,0,0,'',p).looks
assert.equal(pick({love:['Sky']})[0][0].id,10)
assert.equal(pick({love:['Wine']})[0][0].id,11)
assert.equal(pick({traditional:true})[0][0].id,11)
assert.equal(pick({fit:'Relaxed'})[0][0].id,11)
assert.equal(pick({style:'Traditional',avoid:['Wine']})[0][0].id,10)
assert.equal(pick({modest:true,flat:true,love:['Wine']})[0][2].id,14)
assert.equal(pick({modest:true,avoid:['Sky']}).length,0)
assert.equal(pick({avoid:['Wine']},[{...day,lock:'11/12/13'}]).length,0)
assert.equal(pick({long:true},[day,day]).length,0)
assert.equal(pick({love:['Wine']},[day,day])[1][0].id,10)
assert.deepEqual(pick({}),pick(undefined))
console.log('All planner and personalisation checks passed')
