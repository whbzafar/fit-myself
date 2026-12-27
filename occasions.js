// Specialized plans keep their broad category for existing saved looks and ratings.
// Levels are adjustable starting points. Venue and cultural choices are independent.
const occasions=(()=>{
  const catalog={
    'Wedding ceremony':['Wedding',3,'Confirm the dress code and any reserved colours with the couple.',/\bwedding ceremony\b|شادی کی تقریب|विवाह समारोह|حفل زفاف/],
    Engagement:['Wedding',2,'Ask whether the gathering is a family visit or a formal celebration.',/\bengagement\b|منگنی|सगाई|خطوبة/],
    Nikah:['Wedding',2,'Check the ceremony location and ask the host about any clothing guidelines.',/\bni[kk]?ah\b|\bnikkah\b|نکاح|निकाह|عقد القران/],
    Mehndi:['Wedding',2,'If you plan to have henna applied, choose sleeves that stay clear of your hands.',/\b(mehndi|mehendi|henna)\b|مہندی|मेहंदी|मेहँदी|حنة/],
    Walima:['Wedding',3,'Check the reception invitation before choosing a formal or traditional outfit.',/\b(walima|valima|waleema|reception)\b|ولیمہ|वलीमा|وليمة/],
    Eid:['Dinner',2,'Choose a look that works for the visits you have planned. Check any prayer venue guidance.',/\beid\b|عید|ईद|عيد(?! الميلاد)/],
    Diwali:['Dinner',2,'Ask about the family colour theme and plan a layer for evening visits.',/\b(diwali|deepavali)\b|دیوالی|दीवाली|दिवाली|ديوالي/],
    Christmas:['Dinner',2,'Check whether the gathering is a relaxed meal or a dressed-up party.',/\b(christmas|xmas)\b|کرسمس|क्रिसमस|الميلاد/],
    'Job interview':['Work',2,'Ask the recruiter about dress expectations and try the outfit seated.',/\binterview\b|انٹرویو|इंटरव्यू|साक्षात्कार|مقابلة عمل/],
    'Business meeting':['Work',2,'Check the client’s dress code and choose a layer you can remove.',/\bmeeting\b|میٹنگ|کاروباری ملاقات|बैठक|मीटिंग|اجتماع/],
    University:['Everyday',1,'Plan for walking between classes and changing room temperatures.',/\b(university|campus|college)\b|یونیورسٹی|विश्वविद्यालय|कॉलेज|جامعة/],
    Graduation:['Work',2,'Check gown requirements and try your shoes on steps before the ceremony.',/\bgraduation\b|گریجویشن|تقسیم اسناد|दीक्षांत|ग्रेजुएशन|تخرج/],
    Presentation:['Work',2,'Rehearse standing and reaching in the outfit. Check where a microphone can clip.',/\bpresentation\b|پریزنٹیشن|प्रस्तुति|प्रेज़ेंटेशन|عرض تقديمي/],
    Travel:['Everyday',1,'Try sitting with your layers on and keep essentials within reach.',/\b(travel|flight|airport)\b|سفر|यात्रा|सफ़र|رحلة|سفر/],
    Holiday:['Everyday',1,'Choose pieces you can repeat and check the forecast at your destination.',/\b(holiday|vacation)\b|چھٹی|छुट्टी|عطلة/],
    'Outdoor gathering':['Everyday',1,'Check the ground surface, walking distance and forecast before leaving.',/\b(picnic|outdoor gathering|barbecue)\b|پکنک|पिकनिक|نزهة/]
  }
  const venues={
    Indoors:'Take a removable layer for changes in room temperature.',
    Garden:'Choose shoes that work on grass and uneven paths.',
    Outdoors:'Plan a layer for wind or an evening temperature drop.',
    'Place of worship':'Check the venue’s own rules for head coverings, clothing and footwear.',
    'Video call':'Check how colours and patterns look on camera in your actual lighting.',
    'Banquet hall':'Check the invitation and test how the outfit feels seated.'
  }
  function tips(d){
    return [catalog[d.special]?.[2],venues[d.venue]].filter(Boolean)
  }
  function guidance(day,look,profile){
    const notes=tips(day)
    if((day.traditional||profile?.traditional)&&look&&!look.some(x=>x.style==='Traditional')){
      notes.push('No traditional piece in this look. Tag your own in Wardrobe.')
    }
    return notes
  }
  function score(look,d){
    const has=(field,values)=>look.some(x=>values.includes(x[field]))
    const shoe=look.at(-1)
    let bonus=0
    if(d.traditional&&has('style',['Traditional']))bonus+=2.5
    if(['Garden','Outdoors'].includes(d.venue)&&shoe.flat)bonus+=1.2
    if(['Travel','Holiday','Outdoor gathering','University'].includes(d.special)){
      if(shoe.flat)bonus+=.65
      if(has('fit',['Relaxed']))bonus+=.7
    }
    if(['Graduation','Presentation','Job interview','Business meeting'].includes(d.special)){
      if(has('fit',['Tailored']))bonus+=.5
      if(has('style',['Classic','Formal']))bonus+=.4
    }
    if(['Banquet hall','Video call'].includes(d.venue)&&has('fit',['Regular','Relaxed']))bonus+=.3
    return bonus
  }
  function parse(q,next,generic){
    const special=Object.keys(catalog).find(k=>catalog[k][3].test(q))
    let known=false
    if(special){
      const [event,level]=catalog[special]
      Object.assign(next,{special,event,level})
      known=true
    }else if(generic)delete next.special
    const venue=[
      [/garden|lawn|باغ|बगीच|حديقة/,'Garden'],
      [/mosque|church|temple|place of worship|مسجد|मस्जिद|मंदिर|كنيسة/,'Place of worship'],
      [/video call|zoom|online|آن لائن|ऑनलाइन|عبر الفيديو/,'Video call'],
      [/banquet|\bhall\b|ہال|हॉल|قاعة/,'Banquet hall'],
      [/outdoor|outside|کھلے|کھلی فضا|बाहर|الخارج/,'Outdoors'],
      [/indoor|اندر|अंदर|الداخل/,'Indoors']
    ].find(([re])=>re.test(q))
    if(venue){next.venue=venue[1];known=true}
    if(/\btraditional\b|روایتی|पारंपरिक|تقليدي/.test(q)){next.traditional=true;known=true}
    if(/\bmodest\b|مکمل پردہ|पूरा आवरण|محتشم/.test(q)){next.modest=true;known=true}
    const level=/\b(smart|business casual)\b/.test(q)?2:/\b(formal|dressy)\b/.test(q)?3:/\bcasual\b/.test(q)?1:0
    if(level){next.level=level;known=true}
    return known
  }
  return {catalog,venues,tips,guidance,score,parse}
})()
if(typeof module!=='undefined')module.exports=occasions

function occasionControl(d){
  return '<button id="occasionOptions">'+icon('edit')+'<span><b>'+(d.special||'More occasions')+'</b><span class="sub">'+[d.venue,levels[d.level],d.modest&&'Modest coverage',d.traditional&&'Traditional'].filter(Boolean).join(' · ')+'</span></span><span>→</span></button>'
}
function openOccasion(){
  const d=current(),draft={...d}
  const options=(list,current)=>list.map(k=>'<option value="'+esc(k)+'" '+(k===current?'selected':'')+'>'+esc(k)+'</option>').join('')
  modal('Occasion details','<form id="occasionForm">'+
    '<label>Occasion<select id="special"><option value="">'+d.event+'</option>'+options(Object.keys(occasions.catalog),d.special)+'</select></label>'+
    '<div class="grid"><label>Venue<select id="venue"><option value="">Unspecified</option>'+options(Object.keys(occasions.venues),d.venue)+'</select></label>'+
    '<label>Dress level<select id="dress">'+options(levels.slice(1),levels[d.level])+'</select></label></div>'+
    '<span class="sub">Choose the minimum dress level. Follow your invitation or venue rules.</span>'+
    '<label class="rule"><input type="checkbox" id="traditionalDay" '+(d.traditional?'checked':'')+'>Prefer traditional pieces</label>'+
    '<label class="rule"><input type="checkbox" id="modestDay" '+(d.modest?'checked':'')+'>Modest coverage</label>'+
    '<p class="sub">Long sleeves and full-length bottoms or one-pieces. Untagged lengths are excluded.</p>'+
    '<div id="occasionAdvice" aria-live="polite"></div>'+
    (d.lock?'<p>Changing these settings will unlock this day.</p>':'')+
    '<button class="primary">Apply to day</button><button type="button" class="text" id="done">Cancel</button></form>')
  const form=$('occasionForm')
  const changed=()=>['event','special','venue','level','modest','traditional'].some(k=>(draft[k]||'')!==(d[k]||''))
  function update(){
    draft.venue=$('venue').value
    draft.level=levels.indexOf($('dress').value)
    draft.traditional=$('traditionalDay').checked
    draft.modest=$('modestDay').checked
    const preview=changed()?planWithDNA(items,days.map(day=>day===d?{...draft,lock:'',preferred:''}:day),0,data.index,'',data.profile,data.ratings).looks[data.index]:result.looks[data.index]
    const notes=occasions.guidance(draft,preview,data.profile)
    $('occasionAdvice').innerHTML=notes.map(n=>'<p>'+esc(n)+'</p>').join('')+
      (preview?'<div class="row">'+preview.map(pic).join('')+'</div><p>'+preview.map(itemLabel).join(' · ')+'</p>':'<b>No complete match</b>')
  }
  form.onchange=e=>{
    if(e.target.id==='special'){
      draft.special=e.target.value
      const [event,level]=occasions.catalog[draft.special]||[d.event,events[d.event]]
      draft.event=event
      $('dress').value=levels[level]
    }
    update()
  }
  form.onsubmit=e=>{
    e.preventDefault()
    $('modal').close()
    if(changed()){
      Object.assign(d,draft,{lock:''})
      delete d.preferred
      data.previous=''
      data.focus=data.index
      render()
    }
    $('occasionOptions').focus({preventScroll:true})
  }
  update()
}
