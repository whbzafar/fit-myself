const assert=require('node:assert/strict')
const {personalColours,colourDirection,oppositeHue,colourCounts,occasionColours}=require('./colour')
const colours=['Ivory','Sky','Wine','Sand','Ink','Blue','Brown','Black','Olive','Rose']
assert.equal(oppositeHue('#ff0000'),'#00ffff')
assert.equal(oppositeHue('#808080'),'#808080')
assert.equal(oppositeHue(oppositeHue('#99532f')),'#99532f')
assert.equal(colourDirection([1,0,1]),'Warm leaning')
assert.equal(colourDirection([-1,-1,0]),'Cool leaning')
assert.equal(colourDirection([1,0,-1]),'Neutral blend')
for(const a of [-1,0,1])for(const b of [-1,0,1])for(const c of [-1,0,1]){
  for(let n=0;n<=10;n++){
    const p={love:['Rose'],avoid:colours.slice(0,n)}
    const palette=personalColours([a,b,c],p)
    assert.equal(new Set(palette).size,Math.min(5,10-n))
    const trial=occasionColours({event:'Dinner',special:'Eid'},palette,p)
    assert.equal(trial.length,n===10?0:3)
    assert.ok([...trial,...palette].every(x=>!p.avoid.includes(x)))
  }
}
assert.deepEqual(colourCounts([{id:1,color:'Ink',available:true},{id:99,color:'Rose',available:false},{id:100,color:'Rose',available:true}]),[{colour:'Rose',count:2,available:1}])
console.log('All 27 comparison outcomes, exclusions, opposites and wardrobe counts passed')
