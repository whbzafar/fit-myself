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
const scan=require('./photo.js')
function testShape(kind,inside){
 const pixels=[]
 for(let y=0;y<100;y++)for(let x=0;x<100;x++){
   pixels.push(...(inside(Math.abs(x-50),y)?[121,36,56]:[245,245,245]),255)
 }
 const guess=scan(pixels,100,100,{Wine:'#792438',Blue:'#507194',Black:'#282628'})
 assert.deepEqual(guess,kind?{kind,color:'Wine'}:{})
}
testShape('Top',(x,y)=>y>10&&y<86&&x<(y<36?42:25))
testShape('Shoes',(x,y)=>y>42&&y<72&&x<41)
testShape('Bottom',(x,y)=>y>6&&y<95&&x<21&&(y<42||x>4))
testShape('One-piece',(x,y)=>y>7&&y<94&&x<(y<43?13:y*.3))
testShape(null,()=>false)
const own=[{...closet[0],id:1},...closet]
assert.equal(solve(own,[day]).looks[0][0].id,10)
console.log('Silhouette, colour and wardrobe priority checks passed')
testShape('Shoes',(x,y)=>(y<9&&x<18)||(y>33&&y<90&&x<41))
const darkShirt=[]
for(let y=0;y<80;y++)for(let x=0;x<80;x++)
  darkShirt.push(...(x>10&&x<70&&y>5&&y<75?[72,24,35]:[255,255,255]),255)
assert.equal(scan(darkShirt,80,80,{Black:'#282628',Wine:'#792438'}).color,'Wine')
