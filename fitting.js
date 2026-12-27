// Original front-view fashion illustration. Geometry uses wardrobe tags only.
const fitTones=['#eac5a4','#c48d68','#935b40','#58382e']
function validModel(m){
  return !!m&&Number.isInteger(m.tone)&&m.tone>=0&&m.tone<fitTones.length&&
    [0,1,2].includes(m.frame)&&typeof m.tuck==='boolean'
}
function drawFitting(ctx,look,m,ink){
  const get=k=>look.find(x=>x.kind===k)
  const top=get('One-piece')||get('Top'),pants=get('Bottom'),shoe=get('Shoes')
  const skin=fitTones[m.tone],one=top?.kind==='One-piece'
  const path=(d,c,line='#25161547',width=1.6)=>{
    const p=new Path2D(d)
    if(c){ctx.fillStyle=c;ctx.fill(p)}
    if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke(p)}
    return p
  }
  const seam=(d,c='#25161544',w=1.8)=>path(d,null,c,w)
  function shade(c,r){
    const g=ctx.createLinearGradient(-r,0,r,0)
    const rgb=c.slice(1).match(/../g).map(x=>parseInt(x,16))
    for(const [offset,t] of [[0,-.26],[.15,.07],[.27,-.12],[.44,.14],[.63,.04],[.78,-.12],[.9,.03],[1,-.23]])
      g.addColorStop(offset,'rgb('+rgb.map(v=>Math.round(t>0?v+(255-v)*t:v*(1+t))).join(',')+')')
    return g
  }
  function pair(fn){for(const sign of [-1,1]){ctx.save();ctx.scale(sign,1);fn();ctx.restore()}}
  ctx.save()
  ctx.translate(540,214)
  ctx.lineJoin='round'
  ctx.lineCap='round'
  path('M-337 868V357C-337 -71 337 -71 337 357V868Z','#ffffff54',ink+'22',3)
  seam('M-403 868H403',ink+'33')
  ctx.beginPath();ctx.ellipse(0,903,238,19,0,0,Math.PI*2);ctx.fillStyle=ink+'1e';ctx.fill()
  ctx.scale([.86,1,1.18][m.frame],1)
  // Neck, head and articulated arms
  path('M-26 103L-30 151L-100 180L-66 394H66L100 180L30 151L26 103Z',shade(skin,100))
  path('M-27 100L26 98L27 128Q3 163 -28 137Z','#37170835',null)
  path('M0 12C-48 12 -56 48 -45 87Q-41 111 -13 130Q0 137 13 130Q41 111 45 87C56 48 48 12 0 12Z',shade(skin,49))
  pair(()=>{
    path('M79 179Q119 170 127 219L144 330Q158 391 163 464L176 510L168 531L158 526L148 497L142 503L137 474L107 344L79 267Z',shade(skin,168))
    seam('M157 476L168 513M151 473L158 498')
    path('M25 668L34 874H91L96 666Z',shade(skin,100))
  })
  // Base clothing stays visible for incomplete looks.
  const pc=pants?palette[pants.color]:'#aaa39b'
  const end=pants&&!pants.full&&pants.id>=9?789:860
  if(!one){
    path(`M-80 388Q-114 466 -103 551L-99 ${end}H-27L-11 621L0 522L11 621L27 ${end}H99L103 551Q114 466 80 388Z`,shade(pc,110))
    seam('M-85 413Q0 427 85 413M0 413V500Q15 496 15 467V421')
    pair(()=>{
      seam(`M51 502L64 ${end-9}M94 430L65 462M27 ${end-10}H99`,'#17131435',2.5)
      seam('M36 537L47 670L49 540','#ffffff20',5)
    })
  }
  const c=top?palette[top.color]:'#d2cbc1',long=top?.long
  pair(()=>{
    path(long?'M72 168Q123 166 133 222L151 339L171 460L133 469L100 346L73 261Z':'M73 168Q124 162 136 225L144 278L92 291L69 251Z',shade(c,167))
    seam(long?'M132 449L166 441M112 320L142 348':'M95 278L141 266')
  })
  const hem=one?(top.full?848:699):m.tuck&&pants?403:459
  const width=one?153:m.tuck&&pants?86:103
  const outline=path(`M-37 151L-99 174Q-109 233 -91 292L-82 365L-${width} ${hem}Q0 ${hem+17} ${width} ${hem}L82 365L91 292Q109 233 99 174L37 151Q0 192 -37 151Z`,shade(c,width))
  ctx.save();ctx.clip(outline)
  if(top?.id===1)for(let i=-105;i<=105;i+=10)seam('M'+i+' 160v310','#ffffff80',3)
  pair(()=>{
    seam(`M68 263Q44 319 64 366L85 ${hem}`,'#10060013',9)
    seam(`M90 288L49 324M76 364L42 375M0 ${hem-5}L${width} ${hem-13}`,'#27100029')
    if(one)path(`M19 372L35 ${hem+10}H67Z`,'#2810201e',null)
  })
  if(top&&top.level>1&&!one){
    seam('M0 192V470','#21111250',3)
    pair(()=>path('M0 184L36 144L61 164L41 212Z',shade(c,64)))
    for(let y=223;y<hem;y+=38){ctx.fillStyle='#ffffffa6';ctx.beginPath();ctx.arc(0,y,3.3,0,7);ctx.fill()}
  }else seam('M-44 153Q0 209 44 153','#18101840',5)
  if(one)path('M-87 364H87V382H-87Z','#1b0c1640')
  ctx.restore()
  pair(()=>{
    const s=shoe?palette[shoe.color]:'#aca59c'
    path('M28 855L91 852L101 871Q148 892 129 907Q92 916 29 901Z',shade(s,135))
    seam('M30 896Q80 910 133 901','#180f13aa',6)
    seam('M56 866L87 860M64 874L94 869','#fff9ea66',3)
  })
  ctx.restore()
}
