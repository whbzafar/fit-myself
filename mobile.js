// Only the application record is portable. Browser appearance and installation
// preferences stay on the receiving device. Never interpolate file text as HTML.
function backupText(record){
  return JSON.stringify({app:'Fit Raho',version:1,created:new Date().toISOString(),record})
}
function parseBackup(text){
  const check=ok=>{if(!ok)throw Error('Invalid Fit Raho backup')}
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
  const list=(x,max=10000)=>Array.isArray(x)&&x.length<=max
  const string=x=>typeof x==='string'
  const id=x=>Number.isSafeInteger(x)&&x>=0
  const date=x=>string(x)&&/^\d{4}-\d\d-\d\d$/.test(x)&&dateShift(x,0)===x
  const occasion=x=>string(x)&&Object.hasOwn(events,x)
  const shade=x=>string(x)&&Object.hasOwn(palette,x)
  const optional=(x,values)=>x===undefined||x===''||values.includes(x)
  const flags=(x,keys)=>keys.every(k=>x[k]===undefined||typeof x[k]==='boolean')
  const kind=x=>['Top','Bottom','One-piece','Shoes'].includes(x)
  const part=x=>object(x)&&kind(x.kind)&&shade(x.color)&&optional(x.style,['Unspecified',...styles])&&
    optional(x.fit,['Unspecified',...fits])&&optional(x.fabric,['Unspecified',...fabrics])
  const piece=x=>part(x)&&string(x.name)&&x.name.trim()&&[1,2,3].includes(x.level)&&
    typeof x.available==='boolean'&&flags(x,['flat','long','full'])
  const combo=x=>string(x)&&/^(?:\d+\/){1,2}\d+$/.test(x)
  const dated=(map,test)=>object(map)&&Object.entries(map).every(([d,row])=>date(d)&&test(row))
  const file=JSON.parse(text,(k,v)=>{
    check(!['__proto__','constructor','prototype'].includes(k))
    return v
  })
  check(file?.app==='Fit Raho'&&file.version===1&&string(file.created)&&Number.isFinite(Date.parse(file.created)))
  const d=file.record
  check(object(d)&&list(d.items,1000)&&list(d.days,3)&&d.days.length&&id(d.index)&&d.index<d.days.length&&
    id(d.focus)&&d.focus<3&&(d.previous===''||combo(d.previous))&&list(d.saved)&&list(d.ratings,30)&&list(d.worn,30)&&object(d.photos))
  if(d.colourVotes!==undefined)check(list(d.colourVotes,3)&&d.colourVotes.length===3&&d.colourVotes.every(v=>[-1,0,1].includes(v)))
  const closet=new Map()
  for(const x of d.items){
    check(piece(x)&&id(x.id)&&!closet.has(x.id))
    closet.set(x.id,x)
  }
  const has=x=>id(x)&&closet.has(x)
  for(const [key,value] of Object.entries(d.photos)){
    const src=object(value)?value.src:value
    check(has(Number(key))&&String(Number(key))===key&&string(src)&&/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(src))
    if(value.vector!==undefined)check(list(value.vector,8)&&value.vector.every(Number.isFinite))
  }
  for(const day of d.days){
    check(object(day)&&occasion(day.event)&&[1,2,3].includes(day.level)&&flags(day,['flat','long','traditional','modest'])&&
      optional(day.special,Object.keys(occasions.catalog))&&(!day.special||occasions.catalog[day.special][0]===day.event)&&optional(day.venue,Object.keys(occasions.venues))&&
      (day.lock===''||combo(day.lock))&&(!day.preferred||combo(day.preferred))&&
      optional(day.weather,['Hot','Cold','Mild','Rain'])&&optional(day.palette,['Balanced','Tonal','Contrast']))
    if(day.groom!==undefined){
      const g=day.groom
      check(object(g)&&string(g.choice)&&flags(g,['schedule'])&&Object.entries(groomingFields).every(([k,values])=>values.slice(1).includes(g[k])))
    }
  }
  for(const s of d.saved)check(object(s)&&occasion(s.event)&&optional(s.special,Object.keys(occasions.catalog))&&(!s.special||occasions.catalog[s.special][0]===s.event)&&combo(s.key)&&list(s.look,3)&&s.look.length>=2&&s.look.every(x=>piece(x)&&id(x.id)))
  for(const row of [...d.worn,...d.ratings])check(object(row)&&occasion(row.event)&&string(row.key)&&list(row.parts,3)&&row.parts.length>=2&&row.parts.every(x=>part(x)&&has(x.id)))
  check(d.worn.every(w=>date(w.date)&&combo(w.key))&&d.ratings.every(r=>[1,-1].includes(r.vote)))
  if(d.profile!==undefined){
    const p=d.profile
    check(object(p)&&flags(p,['flat','long','modest','traditional'])&&optional(p.style,styles)&&optional(p.fit,fits)&&optional(p.fabric,fabrics)&&
      optional(p.life,['Student','Professional','Traveller','Active'])&&optional(p.budget,['Spend nothing','Open to shopping'])&&optional(p.goal,journeyGoals))
    for(const k of ['love','avoid']){
      p[k]??=[]
      check(list(p[k],10)&&p[k].every(shade))
    }
  }
  if(d.comfort!==undefined)check(list(d.comfort,4000)&&d.comfort.every(x=>object(x)&&has(x.id)&&occasion(x.event)&&[1,-1].includes(x.vote))&&new Set(d.comfort.map(x=>x.event+'|'+x.id)).size===d.comfort.length)
  check(flags(d,['dnaOff','memoryOff'])&&(!d.start||date(d.start)))
  if(d.packed!==undefined)check(list(d.packed)&&d.packed.every(id))
  if(d.tasks!==undefined)check(list(d.tasks)&&d.tasks.every(t=>object(t)&&string(t.label)&&Number.isInteger(t.offset)&&t.offset>=-7&&t.offset<=2&&t.event==='Personal'))
  if(d.finished!==undefined)check(list(d.finished)&&d.finished.every(t=>string(t)&&Array.isArray(JSON.parse(t))))
  if(d.care!==undefined){
    const c=d.care
    check(object(c)&&id(c.serial)&&object(c.times)&&['Morning','Evening'].every(k=>/^([01]\d|2[0-3]):[0-5]\d$/.test(c.times[k])))
    check(dated(c.checks,rows=>list(rows)&&rows.every(id))&&dated(c.versions,rows=>list(rows)&&rows.every(h=>
      object(h)&&id(h.id)&&string(h.name)&&['Morning','Evening'].includes(h.period)&&list(h.week,7)&&h.week.every(v=>id(v)&&v<7))))
  }
  if(d.journey!==undefined){
    const j=d.journey
    check(object(j)&&date(j.start)&&id(j.goal)&&j.goal<3&&dated(j.done,v=>v===true)&&dated(j.journal,v=>object(v)&&string(v.text)&&list(v.ids,3)&&v.ids.every(has)))
    check([...Object.keys(j.done),...Object.keys(j.journal)].every(k=>k>=j.start&&k<=dateShift(j.start,29)))
  }
  if(d.studioPins!==undefined)check(list(d.studioPins,12)&&d.studioPins.every(p=>object(p)&&(p.model===undefined||validModel(p.model))&&id(p.paper)&&p.paper<3&&list(p.layers,3)&&p.layers.every(t=>
    object(t)&&has(t.id)&&t.kind===closet.get(t.id).kind&&list(t.box,4)&&t.box.length===4&&t.box.every(Number.isFinite))))
  if(d.shopping!==undefined){
    const s=d.shopping
    const money=n=>Number.isFinite(n)&&n>=0&&n<=999999999
    check(object(s)&&(s.budget===null||money(s.budget))&&list(s.list)&&s.list.every(x=>object(x)&&piece(x.piece)&&money(x.price)&&id(x.wears)&&x.wears>0))
  }
  return d
}

const deviceApp=(()=>{
  let prompt,registration,mode='Offline file',revision=0
  const hosted=location.protocol==='https:'||location.protocol==='http:'
  function update(){
    if(!$('appStatus'))return
    $('appStatus').textContent=registration?.waiting?'Update ready. Close all Fit Raho tabs and reopen.':mode
    $('installApp').hidden=!prompt
    $('checkApp').hidden=!registration
  }
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;update()})
  window.addEventListener('appinstalled',()=>{prompt=null;update()})
  if(hosted&&document.querySelector('link[rel=manifest]')){
    mode='Offline setup unavailable'
    if('serviceWorker' in navigator&&window.isSecureContext){
      mode='Preparing offline access'
      navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
        registration=reg
        const watch=()=>{
          const worker=reg.installing
          worker?.addEventListener('statechange',()=>{
            if(worker.state==='redundant'&&!reg.active)mode='Offline setup unavailable'
            update()
          })
        }
        watch()
        reg.addEventListener('updatefound',watch)
        update()
        return navigator.serviceWorker.ready
      }).then(()=>{mode='Ready offline';update()}).catch(()=>{mode='Offline setup unavailable';update()})
    }
  }
  const size=bytes=>bytes>=1048576?(bytes/1048576).toFixed(2)+' MB':Math.ceil(bytes/1024)+' KB'
  const bytes=value=>new Blob([JSON.stringify(value)]).size
  const describe=d=>'<div class="backupCounts">'+[[d.items.filter(x=>x.id>=9).length,'My wardrobe'],[Object.keys(d.photos).length,'Photos'],[d.saved.length,'Saved looks'],[Object.keys(d.journey?.journal||{}).length,'Journal']].map(([n,label])=>'<span><b>'+n+'</b>'+label+'</span>').join('')+'</div>'
  function manage(){
    $('settings').open=false
    modal('App &amp; backups','<section id="devicePanel"><div class="appBanner"><strong>Fit Raho</strong><span id="appStatus" role="status"></span></div>'+
      '<button class="primary" id="installApp" hidden>Install app</button><button id="checkApp" class="text" hidden>Check for updates</button>'+
      '<p class="sub">'+(mode==='Offline file'?'This file works offline. Installation requires the hosted app.':'Use your browser menu to install or add to Home Screen when supported.')+'</p>'+
      '<h3>Local data</h3>'+describe(data)+'<p>App data · '+size(bytes(data))+'<br>Photos · '+size(Object.keys(data.photos).length?bytes(data.photos):0)+'</p>'+
      '<p>Backups include photos, preferences, history and private notes. The file is not encrypted. Keep it private.</p>'+
      '<button id="downloadBackup" class="primary">Download backup</button>'+
      '<button id="chooseBackup" class="outline">Restore from file</button><input hidden type="file" id="backupFile" accept=".json,application/json">'+
      '<p class="sub">To transfer, move the file to your other device and restore it there. Theme and language stay on each device.</p>'+
      '<div id="backupStatus" role="status"></div><div id="backupReview"></div>'+
      '<button id="photoManage" class="text">Manage photos</button></section>')
    const status=$('backupStatus'),review=$('backupReview'),input=$('backupFile')
    update()
    $('installApp').onclick=async()=>{
      const event=prompt
      prompt=null
      update()
      if(event)await event.prompt()
    }
    $('checkApp').onclick=async()=>{
      try{await registration.update();update();status.textContent='Update check requested.'}
      catch{status.textContent='Connect to check for updates.'}
    }
    $('downloadBackup').onclick=()=>{
      downloadPlan('Fit-Raho-'+careDate()+'.json',backupText(data),'application/json')
    }
    const withPhotos=items.filter(x=>data.photos[x.id])
    $('photoManage').hidden=!withPhotos.length
    $('photoManage').onclick=()=>{
      modal('Manage photos','<p>Open a piece, remove its photo and save to free space.</p>'+
        withPhotos.map(x=>'<button class="dayTile" data-edit="'+x.id+'">'+pic(x)+'<span>'+itemLabel(x)+'</span><span>'+size(bytes(data.photos[x.id]))+'</span></button>').join('')+
        '<button class="text" id="photoBack">Back</button>')
      $('photoBack').onclick=manage
    }
    $('chooseBackup').onclick=()=>input.click()
    input.onchange=async()=>{
      const file=input.files[0]
      input.value=''
      if(!file)return
      const request=++revision
      review.replaceChildren()
      status.textContent='Checking backup…'
      try{
        if(file.size>12*1024*1024)throw Error()
        const incoming=parseBackup(await file.text())
        for(const photo of Object.values(incoming.photos)){
          const image=new Image()
          image.src=photo.src||photo
          await image.decode()
          if(request!==revision||!review.isConnected)return
        }
        if(request!==revision||!review.isConnected)return
        status.textContent='Backup preview'
        review.innerHTML=describe(incoming)+'<p>Restoring replaces all current app data. Download your existing backup first.</p>'+
          '<button id="restoreBackup" class="primary">Replace and reload</button><button id="cancelBackup" class="text">Cancel</button>'
        $('cancelBackup').onclick=()=>{review.replaceChildren();status.textContent=''}
        $('restoreBackup').onclick=()=>{
          try{writeRecord(incoming)}
          catch{status.textContent='Not enough storage or access denied. Current data is unchanged.';return}
          location.reload()
        }
      }catch{
        if(request===revision)status.textContent='Cannot read this backup. Current data is unchanged.'
      }
    }
  }
  $('manageApp').onclick=manage
  $('manageFooter').onclick=manage
  return {manage}
})()
