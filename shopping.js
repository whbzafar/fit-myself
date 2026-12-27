// Compare one hypothetical addition at a time. Keep the shopping list out of
// the real planner until the user explicitly saves a piece to their wardrobe.
const shopEligible=typeof module==='undefined'?eligiblePiece:require('./planner').eligiblePiece
function shoppingContext(items,day,profile={}){
  const owned=items.filter(x=>x.id>=9)
  const usable=owned.filter(x=>shopEligible(x,day,profile))
  const group=kind=>usable.filter(x=>x.kind===kind)
  const tops=group('Top'),bottoms=group('Bottom'),singles=group('One-piece'),shoes=group('Shoes')
  const count=(tops.length*bottoms.length+singles.length)*shoes.length
  const missing=[]
  if(!shoes.length)missing.push('Shoes')
  if(!singles.length&&(!tops.length||!bottoms.length)){
    if(!tops.length)missing.push('Top')
    if(!bottoms.length)missing.push('Bottom')
    missing.push('One-piece')
  }
  return {day,profile,owned,tops,bottoms,singles,shoes,count,missing}
}
function assessPurchase(ctx,entry,budget){
  const {day,profile,owned,tops,bottoms,singles,shoes,count}=ctx
  const {piece:x,price,wears}=entry
  const similar=owned.filter(y=>y.kind===x.kind&&y.color===x.color)
  const eligible=shopEligible(x,day,profile)
  const examples=[]
  let added=0
  // Count the full Cartesian product but materialise at most three previews.
  function combinations(...groups){
    added+=groups.reduce((n,g)=>n*g.length,1)
    if(groups.some(g=>!g.length))return
    function visit(i,parts){
      if(i===groups.length){examples.push(parts);return}
      for(const item of groups[i]){
        if(examples.length===3)return
        visit(i+1,[...parts,item])
      }
    }
    visit(0,[])
  }
  if(eligible)switch(x.kind){
    case 'Top':combinations([x],bottoms,shoes);break
    case 'Bottom':combinations(tops,[x],shoes);break
    case 'One-piece':combinations([x],shoes);break
    case 'Shoes':combinations(singles,[x]);combinations(tops,bottoms,[x]);break
  }
  const missing=[]
  if(eligible&&!added){
    if(x.kind!=='Shoes'&&!shoes.length)missing.push('Shoes')
    if(x.kind==='Top'&&!bottoms.length)missing.push('Bottom')
    if(x.kind==='Bottom'&&!tops.length)missing.push('Top')
    if(x.kind==='Shoes')missing.push(...ctx.missing.filter(k=>k!=='Shoes'))
  }
  const perWear=price/wears
  const verdict=profile.budget==='Spend nothing'&&price>0?'Spend nothing':
    budget!=null&&price>budget?'Over budget':
    !eligible?'Outside your filters':!added?'No complete outfit':
    similar.length?'Check similar pieces':!count?'Fills a gap':'Worth considering'
  return {entry,added,missing,examples,similar,eligible,perWear,verdict}
}
function rankPurchases(ctx,list,budget){
  const order=['Fills a gap','Worth considering','Check similar pieces','No complete outfit','Outside your filters','Over budget','Spend nothing']
  return list.map(entry=>assessPurchase(ctx,entry,budget)).sort((a,b)=>
    order.indexOf(a.verdict)-order.indexOf(b.verdict)||b.added-a.added||a.perWear-b.perWear||a.entry.price-b.entry.price)
}
if(typeof module!=='undefined')module.exports={shoppingContext,assessPurchase,rankPurchases}

function openShopping(){
  const day=current(),ctx=shoppingContext(items,day,data.profile)
  const shop=data.shopping||={list:[],budget:null}
  const number=n=>new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:3}).format(n)
  const label=x=>'<bdi translate="no">'+esc(x.name)+'</bdi>'
  const intro='<div class="shopIntro"><small>'+ (day.special||day.event)+' · '+levels[day.level]+'</small><h3>Should I buy this?</h3>'+
    '<p>Compare one item at a time with your available clothes. Samples and day locks are ignored.</p>'+
    '<div><b>'+ctx.count+'</b> Current combinations</div></div>'
  const money=(key,text,value,required='')=>'<label>'+text+'<input type="number" inputmode="decimal" name="'+key+'" min="0" max="999999999" step="0.001" '+required+' value="'+(value??'')+'"></label>'
  function focusHeading(){
    $('heading').tabIndex=-1
    $('heading').focus({preventScroll:true})
  }
  function home(){
    const ranked=rankPurchases(ctx,shop.list,shop.budget)
    modal('Smart shopping','<section class="shopping">'+intro+
      (ctx.profile.budget==='Spend nothing'?'<p class="recap">Spend nothing · <button class="text" id="shopProfile">Edit preferences</button></p>':'')+
      (!ctx.owned.length?'<p>Add your clothes for accurate comparisons.</p>':'')+
      (ctx.missing.length?'<h3>Wardrobe gaps</h3><p>Try separates or a one-piece with shoes.</p><div class="shopGaps">'+ctx.missing.map(k=>'<button class="outline" data-gap="'+k+'">'+k+'</button>').join('')+'</div>':'')+
      '<button class="primary" id="shopNew">Check a purchase</button>'+
      '<button class="text" id="edit">Review wardrobe</button>'+
      '<form id="shopLimit">'+money('budget','Budget per item',shop.budget)+'<button class="outline">Update</button></form>'+
      '<span class="sub">Use one currency. Leave the budget blank for no limit.</span>'+
      '<h3>Shortlist</h3><p>Ranked by verdict, new combinations and estimated cost per wear.</p>'+
      ranked.map(r=>'<button class="shopRow" data-shop="'+shop.list.indexOf(r.entry)+'">'+swatch(r.entry.piece.color)+'<span>'+label(r.entry.piece)+'<span class="sub">'+r.verdict+'</span></span><span>'+number(r.entry.price)+'<span class="sub">+'+r.added+' combinations</span></span></button>').join('')+
      (!ranked.length?'<div class="recap">Save an item to compare it here.</div>':'')+'</section>')
    $('shopNew').onclick=()=>editor()
    if($('shopProfile'))$('shopProfile').onclick=()=>startProfile()
    for(const b of $('inside').querySelectorAll('[data-gap]'))b.onclick=()=>editor(undefined,b.dataset.gap)
    for(const b of $('inside').querySelectorAll('[data-shop]'))b.onclick=()=>report(shop.list[+b.dataset.shop])
    $('shopLimit').onsubmit=e=>{
      e.preventDefault()
      const value=e.target.elements.budget.value
      shop.budget=value===''?null:Number(value)
      persist()
      home()
      $('shopLimit').elements.budget.focus()
    }
    focusHeading()
  }
  function editor(entry,kind='Top',original=entry){
    const x=entry?.piece||{name:'',kind,color:'Ink',level:day.level,flat:true,long:!!(day.long||day.modest||ctx.profile.long||ctx.profile.modest),full:!!(ctx.profile.modest||day.modest)}
    modal('Check a purchase','<form class="shopping" id="shopForm"><p>'+ (day.special||day.event)+' · '+levels[day.level]+'</p>'+
      '<div class="grid">'+money('price','Price',entry?.price,'required')+
      '<label>Expected wears<input name="wears" type="number" min="1" max="100000" step="1" required value="'+(entry?.wears??'')+'"></label></div>'+
      '<span class="sub">Use one currency. Leave the budget blank for no limit.</span>'+
      money('limit','Budget per item',shop.budget)+pieceFields(x)+
      '<button class="primary">Evaluate</button></form><button class="text" id="shopBack">Back to shortlist</button>')
    const form=$('shopForm')
    setupPieceFields(form,x)
    $('shopBack').onclick=home
    form.onsubmit=e=>{
      e.preventDefault()
      const f=new FormData(form),piece=readPieceForm(f)
      if(!piece.name){form.elements.title.value='';form.reportValidity();return}
      shop.budget=f.get('limit')===''?null:Number(f.get('limit'))
      persist()
      report({piece,price:Number(f.get('price')),wears:Number(f.get('wears'))},original)
    }
    focusHeading()
  }
  function report(entry,original=entry){
    const r=assessPurchase(ctx,entry,shop.budget),idx=shop.list.indexOf(original)
    const {piece:x,price,wears}=entry
    const reasons=[ctx.profile.love?.includes(x.color)&&x.color,ctx.profile.style===x.style&&x.style,
      ctx.profile.traditional&&x.style==='Traditional'&&x.style,ctx.profile.fit===x.fit&&x.fit,ctx.profile.fabric===x.fabric&&x.fabric].filter(Boolean)
    const buyable=['Fills a gap','Worth considering'].includes(r.verdict)
    modal('Smart shopping','<section class="shopping"><div class="shopIntro '+(buyable?'positive':'')+'"><small>'+ (day.special||day.event)+' · '+x.kind+' · '+x.color+'</small><h3>'+label(x)+'</h3><strong>'+r.verdict+'</strong></div>'+
      '<div class="shopStats"><div><b>+'+r.added+'</b>New combinations</div><div><b>'+(r.perWear>0&&r.perWear<.001?'&lt;0.001':number(r.perWear))+'</b>Estimated cost per wear</div></div>'+
      '<p>'+number(price)+' ÷ '+wears+' · Expected wears</p>'+
      (shop.budget!=null?'<p>Budget per item · '+number(shop.budget)+'</p>':'')+
      (reasons.length?'<p>Matches your choices · '+[...new Set(reasons)].map(esc).join(' · ')+'</p>':'')+
      (!r.eligible?'<p>Check dress level, excluded colours and coverage.</p>':!r.added?'<p>Missing compatible pieces</p><div class="shopGaps">'+r.missing.map(k=>'<span class="recap">'+k+'</span>').join('')+'</div>':'')+
      (r.similar.length?'<h3>Same category and colour</h3>'+r.similar.map(y=>'<div class="entry">'+pic(y)+label(y)+(y.available?'':' · Unavailable')+'</div>').join(''):'')+
      (r.examples.length?'<h3>Outfit examples</h3>'+r.examples.map(parts=>'<div class="shopLook"><div class="row">'+parts.map(pic).join('')+'</div>'+parts.map(label).join(' · ')+'</div>').join(''):'')+
      '<button id="shopSave" class="primary">'+(idx<0?'Save to shortlist':'Update shortlist')+'</button>'+
      '<div class="shopGaps"><button id="shopEdit" class="outline">Edit</button><button class="text" id="shopBack">Back to shortlist</button>'+
      (idx<0?'':'<button id="shopRemove" class="text">Remove</button>')+'</div></section>')
    $('shopEdit').onclick=()=>editor(entry,x.kind,original)
    $('shopBack').onclick=home
    $('shopSave').onclick=()=>{
      if(idx<0)shop.list.push(entry)
      else shop.list[idx]=entry
      persist()
      home()
    }
    if(idx>=0)$('shopRemove').onclick=()=>{shop.list.splice(idx,1);persist();home()}
    focusHeading()
  }
  home()
}
