// Keep only the last displayed summary in memory for the briefing.
let briefWeather
const forecastHours=['temperature_2m','apparent_temperature','relative_humidity_2m','precipitation_probability','wind_speed_10m']
const forecastPeriods=[['Morning',6,12],['Afternoon',12,18],['Evening',18,24]]
function forecastSummary(hourly,date,period){
  const [,from,to]=forecastPeriods[period]
  const rows=[]
  for(let hour=from;hour<to;hour++){
    const i=hourly.time.indexOf(date+'T'+String(hour).padStart(2,'0')+':00')
    if(i<0)continue
    const row=forecastHours.map(k=>hourly[k]?.[i])
    if(row.every(Number.isFinite)&&row[2]>=0&&row[2]<=100&&row[3]>=0&&row[3]<=100&&row[4]>=0)rows.push(row)
  }
  if(rows.length!==to-from)return null
  const mean=k=>Math.round(rows.reduce((sum,r)=>sum+r[k],0)/rows.length)
  const max=k=>Math.round(Math.max(...rows.map(r=>r[k])))
  const feels=mean(1),humidity=mean(2),wet=max(3),wind=max(4)
  const temp=feels<13?'Cold':feels>=26?'Hot':'Mild'
  return {air:mean(0),feels,humidity,wet,wind,temp,weather:wet>=40?'Rain':temp}
}
function forecastBonus(look,f){
  let bonus=f.weather==='Rain'?weatherScore(look,f.temp):0
  for(const x of look){
    if(f.humidity>=75&&f.feels>=20&&['Cotton','Linen'].includes(x.fabric))bonus+=.5
    if(f.wind>=25&&f.feels<20&&x.long)bonus+=.6
  }
  return bonus
}
if(typeof module!=='undefined')module.exports={forecastSummary,forecastBonus}

function openForecast(){
  const tr=displayPrefs.translate
  modal('Weather & outfits',`<section id="skyRoom">
    <p class="sub">Search sends your city to Open-Meteo. Location sends coordinates rounded to 0.1°. Neither is saved in Fit Raho.</p>
    <form id="findCity"><input id="skyCity" aria-label="City" placeholder="City" required minlength="2" maxlength="80"><button class="outline">Search</button></form>
    <button id="locate" class="text">Use my location</button>
    <div role="status" id="skyStatus"></div><div id="skyCities"></div><div id="skyBody"></div>
    <p class="sub">Manual weather is always available in the planner.</p>
    <a class="sub" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Weather data by Open-Meteo ↗</a>
  </section>`)
  const room=$('skyRoom'),status=$('skyStatus'),body=$('skyBody'),cities=$('skyCities')
  let controller,place,forecast,offset=0,period=0,fahrenheit=false,revision=0
  const active=id=>room.isConnected&&$('modal').open&&revision===id
  $('modal').addEventListener('close',()=>{revision++;controller?.abort();room.replaceChildren()},{once:true})
  function begin(){
    controller?.abort()
    controller=new AbortController()
    status.textContent='Checking weather…'
    cities.replaceChildren()
    body.replaceChildren()
    return ++revision
  }
  async function request(url,id){
    const abort=controller
    const timeout=setTimeout(()=>abort.abort(),12000)
    try{
      const response=await fetch(url,{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
      if(!response.ok)throw Error()
      const obj=await response.json()
      if(active(id))return obj
    }catch{
      if(active(id))status.textContent='Weather unavailable. Try again or choose conditions manually.'
    }finally{clearTimeout(timeout)}
  }
  $('findCity').onsubmit=async e=>{
    e.preventDefault()
    const query=$('skyCity').value.trim()
    if(query.length<2)return
    const id=begin()
    const response=await request('https://geocoding-api.open-meteo.com/v1/search?'+new URLSearchParams({name:query,count:5,language:document.documentElement.lang}),id)
    if(!response||!active(id))return
    const valid=Array.isArray(response.results)?response.results.filter(p=>typeof p.name==='string'&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)).slice(0,5):[]
    status.textContent=valid.length?'Choose a city':'No cities found. Try a different spelling.'
    for(const p of valid){
      const label=[p.name,p.admin1,p.country].filter(Boolean).join(', ')
      const btn=document.createElement('button')
      btn.className='outline'
      btn.setAttribute('translate','no')
      btn.textContent=label
      btn.onclick=()=>load(label,p.latitude,p.longitude)
      cities.append(btn)
    }
  }
  $('locate').onclick=()=>{
    const id=begin()
    const denied=()=>{if(active(id))status.textContent='Location unavailable. Search by city instead.'}
    if(!navigator.geolocation)return denied()
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(active(id))load(tr('Nearby'),coords.latitude,coords.longitude)
    },denied,{enableHighAccuracy:false,timeout:10000,maximumAge:300000})
  }
  let fetchedAt
  async function load(label,lat,lon){
    const id=begin()
    const args={latitude:lat.toFixed(1),longitude:lon.toFixed(1),hourly:forecastHours.join(','),timezone:'auto',forecast_days:2,wind_speed_unit:'kmh'}
    const response=await request('https://api.open-meteo.com/v1/forecast?'+new URLSearchParams(args),id)
    if(!response||!active(id))return
    if(!Array.isArray(response.hourly?.time)||!/^\d{4}-\d\d-\d\dT00:00$/.test(response.hourly.time[0])){
      status.textContent='Weather unavailable. Try again or choose conditions manually.'
      return
    }
    place={label,lat:+args.latitude,lon:+args.longitude}
    briefWeather=null
    fetchedAt=Date.now()
    forecast=response
    status.textContent=''
    offset=0
    period=0
    show()
  }
  function show(previousLook){
    const date=dateShift(forecast.hourly.time[0].slice(0,10),offset)
    const f=forecastSummary(forecast.hourly,date,period)
    const tabs=(choices,value,key)=>'<div class="tripTabs">'+choices.map((s,i)=>'<button data-'+key+'="'+i+'" aria-pressed="'+(i===value)+'">'+s+'</button>').join('')+'</div>'
    body.innerHTML='<div class="stylistLine"><strong translate="no">'+esc(place.label)+'</strong><button class="text" id="skyRefresh">Refresh</button></div>'+
      tabs(['Today','Tomorrow'],offset,'when')+tabs(forecastPeriods.map(x=>x[0]),period,'period')+
      '<div class="sub" translate="no">'+date+' · '+forecastPeriods[period][1]+':00 – '+forecastPeriods[period][2]+':00 · '+esc(forecast.timezone||'')+'</div><section id="skyDetail"></section>'
    $('skyRefresh').onclick=()=>load(place.label,place.lat,place.lon)
    for(const btn of body.querySelectorAll('[data-when]'))btn.onclick=()=>{offset=+btn.dataset.when;show()}
    for(const btn of body.querySelectorAll('[data-period]'))btn.onclick=()=>{period=+btn.dataset.period;show()}
    const detail=$('skyDetail')
    if(!f){detail.textContent='Weather unavailable. Try again or choose conditions manually.';return}
    const format=t=>(fahrenheit?Math.round(32+t*1.8):t)+'°'+(fahrenheit?'F':'C')
    briefWeather={date,time:fetchedAt,period:forecastPeriods[period][0],temp:format(f.air),weather:f.weather}
    const tips=[weatherTips[f.temp]]
    if(f.weather==='Rain')tips.push('Pack an umbrella and check the grip of your shoes.')
    if(f.humidity>=75&&f.feels>=20)tips.push('Choose loose cotton or linen for humid air.')
    if(f.wind>=25)tips.push('Secure loose layers and choose a wind-resistant outer layer.')
    if(offset)tips.push('Lay out the outfit tonight and check the forecast before leaving.')
    detail.innerHTML=`<div class="skyPanel"><div class="stylistLine"><b>${format(f.air)}</b><span><span>Feels like</span> · ${format(f.feels)}</span><button id="skyUnit" class="outline">${fahrenheit?'°C':'°F'}</button></div>
      <div class="skyStats"><div><strong>${f.wet}%</strong>Peak precipitation chance</div><div><strong>${f.humidity}%</strong>Humidity</div><div><strong>${f.wind} km/h</strong>Peak wind</div></div></div>
      <div id="skyOutfit"></div><ul>${tips.map(s=>'<li>'+esc(s)+'</li>').join('')}</ul>`
    let selectedLook=previousLook
    $('skyUnit').onclick=()=>{fahrenheit=!fahrenheit;show(selectedLook)}
    const start=data.start||careDate()
    const index=[0,1,2].find(i=>dateShift(start,i)===date)
    const inside=index!==undefined&&index<=days.length
    const original=inside?days[index]:null
    const day={...(original||{...newDay(),event:'Everyday',level:1}),weather:f.weather}
    delete day.preferred
    const reserved=new Set(result.looks.filter((_,i)=>i!==index).map(l=>l[0].id))
    const pool=items.filter(x=>!reserved.has(x.id))
    function suggest(previous=''){
      const look=previousLook||planLooks(pool,[day],0,0,previous,data.profile,data.ratings,data.dnaOff?[]:currentDNA().signals,null,l=>forecastBonus(l,f),memoryNotes()).looks[0]
      previousLook=null
      selectedLook=look
      const slot=$('skyOutfit')
      slot.innerHTML='<div class="stylistLine"><strong>'+esc(day.special||day.event)+' · '+f.weather+'</strong><small>'+(inside?'Day '+(index+1):'Preview only')+'</small></div>'
      if(!look){slot.insertAdjacentHTML('beforeend','<p>No complete match. Check your available pieces, profile filters and other days. Try another occasion or add a piece.</p>');return}
      slot.insertAdjacentHTML('beforeend','<div class="stylistLook">'+look.map(x=>'<div>'+pic(x)+'<span>'+itemLabel(x)+'</span></div>').join('')+'</div>'+
        (look.some(x=>x.id<9)?'<span class="sub">Includes samples.</span>':'')+
        (day.lock?'<p>This day is locked. Unlock it in the planner to apply changes.</p>':'<div class="stylistLine"><button class="outline" id="skyAnother">Another look</button>'+(inside?'<button class="primary" id="skyApply">Use this suggestion</button>':'')+'</div>')+
        '<span role="status" id="skyMessage"></span>')
      if(day.lock)return
      if(previous===ids(look))$('skyMessage').textContent='This is the only match with these settings.'
      $('skyAnother').onclick=()=>suggest(ids(look))
      if(!inside)return
      $('skyApply').onclick=()=>{
        const plan=days.map((d,i)=>result.looks[i]&&!d.lock?{...d,preferred:ids(result.looks[i])}:d)
        plan[index]={...day,preferred:ids(look)}
        const check=planWithDNA(items,plan,0,index,'',data.profile,data.ratings).looks[index]
        if(!check||ids(check)!==ids(look)||(!data.start&&careDate()!==start)){
          $('skyMessage').textContent='No complete match. Review the other days first.'
          return
        }
        try{writeRecord({...data,days:plan,index,focus:index,previous:''})}
        catch{$('skyMessage').textContent='Could not save changes. Check browser storage.';return}
        days.splice(0,days.length,...plan)
        data.index=data.focus=index
        data.previous=''
        $('modal').close()
        render()
      }
    }
    suggest()
  }
}
