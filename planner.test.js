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
console.log('All planner checks passed')
