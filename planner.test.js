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
const field=new Uint8ClampedArray(30*30*4).fill(255)
for(let y=6;y<24;y++)for(let x=7;x<23;x++){
  if(y!==14||x!==14)field.set([21,45,109,255],(30*y+x)*4)
}
assert.equal(scan.isolate(field,30,30),true)
assert.equal(field[3],0)
assert.equal(field[(14*30+14)*4+3],255)
assert.equal(field[(11*30+11)*4+3],255)
assert.equal(scan.isolate(new Uint8Array(400).fill(255),10,10),false)
const example=[1,.75,1,.9,.7,.7,.68,0]
assert.equal(scan.recogniseShape(example,[]).kind,'Top')
assert.deepEqual(scan.recogniseShape(example,[{kind:'One-piece',vector:example}]),{kind:'One-piece',learned:true})
const occasionCloset=[...closet.slice(0,3),{...closet[4],id:21},{...closet[3],id:22,level:3}]
const shoesFor=event=>solve(occasionCloset,[{event,level:2}]).looks[0].at(-1).id
assert.equal(shoesFor('Work'),21)
assert.equal(shoesFor('Dinner'),22)
assert.equal(solve(occasionCloset,[{event:'Dinner',level:2,flat:true}]).looks[0].at(-1).id,21)
console.log('Cutout, local learning and occasion checks passed')
const work={event:'Work',level:2}
const rainy=solve.coachRequest('A rainy dinner with flat shoes',work).next
assert.deepEqual(rainy,{event:'Dinner',level:2,weather:'Rain',flat:true})
assert.equal(solve.coachRequest('another look',rainy).next.weather,'Rain')
assert.equal(solve.coachRequest('what do I pack?',rainy).prep,true)
assert.equal(solve.coachRequest('xyz',rainy).known,false)
const pieces=closet.map(x=>({...x}))
pieces[0].fabric='Wool'
pieces[1].fabric='Linen'
const suggest=(weather,ratings=[],profile={},extra={})=>solve(pieces,[{...work,weather,...extra}],0,0,'',profile,ratings).looks[0]
assert.equal(suggest('Hot')[0].id,11)
assert.equal(suggest('Cold')[0].id,10)
assert.equal(suggest('Hot',[],{avoid:['Wine']})[0].id,10)
assert.equal(suggest('Rain').at(-1).flat,true)
const firstLook=suggest('')
const feedback=[{event:'Work',key:solve.ratingKey(firstLook,work),parts:firstLook,vote:-1}]
assert.notEqual(solve.ratingKey(suggest('',feedback),work),feedback[0].key)
assert.deepEqual(suggest('Hot',feedback,{}, {lock:firstLook.map(x=>x.id).join('/')}),firstLook)
assert.equal(solve.feedbackScore(firstLook,rainy,feedback),0)
assert.equal(suggest('Hot',feedback,{flat:true}).at(-1).flat,true)
console.log('Fit Raho weather, conversation and rating checks passed')
assert.equal(solve.coachRequest('office at 90°F',work).next.weather,'Hot')
assert.equal(solve.coachRequest('wedding at 6 C',work).next.weather,'Cold')
