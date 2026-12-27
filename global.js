// Display preferences are independent of the wardrobe and work without storage.
const displayPrefs = (() => {
  const get = key => {try {return localStorage.getItem('raho.'+key)} catch {return null}}
  const put = (key,value) => {try {localStorage.setItem('raho.'+key,value)} catch {}}
  const selector=document.getElementById('language'), lite=document.getElementById('lite')
  selector.value=['ur','hi','ar'].includes(get('language'))?get('language'):'en'
  lite.checked=get('lite')===null?!!navigator.connection?.saveData:get('lite')==='true'
  const rows=new Map(translations.trim().split(/\r?\n/).map(row=>{
    const [key,...values]=row.split('|')
    return [key,values]
  }))
  const sentences=[...rows.keys()].filter(key=>key.includes("@")).map(key=>key.split("@"))
  let index
  function translate(text){
    if(index<0)return text
    if(rows.has(text))return rows.get(text)[index]
    if(text.includes('\n'))return text.split('\n').map(translate).join('\n')
    for(const [prefix,suffix] of sentences){
      if(!text.startsWith(prefix)||!text.endsWith(suffix))continue
      const name=text.slice(prefix.length,-suffix.length)
      const label=names.includes(name)?translate(name):name
      return rows.get(prefix+'@'+suffix)[index].replace('@',()=>label)
    }
    // Translate complete labels, including labels alongside a count or separator.
    return text.split(/(\s*[·+→/　()\d]+\s*)/).map(part=>{
      const key=part.trim()
      return rows.has(key)?part.replace(key,rows.get(key)[index]):part
    }).join('').replace(/→/g,document.dir==='rtl'?'←':'→')
  }
  const originals=new WeakMap()
  function apply(node){
    if(node.nodeType===3){
      const parent=node.parentElement
      if(!parent||parent.closest('script,style,textarea,.mine,[translate=no]'))return
      if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.value=parent.value
      const source=originals.get(node)??node.data
      originals.set(node,source)
      const next=translate(source)
      if(next!==node.data)node.data=next
      return
    }
    if(node.nodeType!==1||node.matches('script,style,[translate=no]'))return
    for(const attr of ['aria-label','placeholder','title']){
      if(!node.hasAttribute(attr))continue
      const key='data-original-'+attr
      if(!node.hasAttribute(key))node.setAttribute(key,node.getAttribute(attr))
      node.setAttribute(attr,translate(node.getAttribute(key)))
    }
    for(const child of node.childNodes)apply(child)
  }
  function sync(){
    index=['ur','hi','ar'].indexOf(selector.value)
    document.documentElement.lang=selector.value
    document.dir=['ur','ar'].includes(selector.value)?'rtl':'ltr'
    document.title='Fit Raho · '+translate('Outfit planner')
    document.body.classList.toggle('lite',lite.checked)
    apply(document.body)
  }
  selector.onchange=()=>{put('language',selector.value);sync();drawIntro(current())}
  lite.onchange=()=>{put('lite',lite.checked);document.body.classList.toggle('lite',lite.checked);render()}
  sync()
  new MutationObserver(records=>{
    if(index<0)return
    for(const record of records)for(const node of record.addedNodes)if(node.isConnected)apply(node)
  }).observe(document.body,{childList:true,subtree:true})
  return {translate, get lite(){return lite.checked}}
})()

function garmentTemplates(form){
  const choices=[
    ['Kurta','Top'],['Shalwar','Bottom'],['Sari','One-piece'],['Shalwar kameez','One-piece'],
    ['Abaya','One-piece'],['Thobe','One-piece'],['Kaftan','One-piece'],['Khussa','Shoes']
  ]
  const menu=form.elements.template
  choices.forEach(([name],i)=>menu.add(new Option(displayPrefs.translate(name),String(i))))
  menu.onchange=()=>{
    if(!menu.value)return
    const [name,kind]=choices[Number(menu.value)]
    const title=form.elements.title
    if(!title.value||title.value===menu.dataset.previous)title.value=displayPrefs.translate(name)
    menu.dataset.previous=displayPrefs.translate(name)
    form.elements.kind.value=kind
    form.elements.kind.onchange()
    form.elements.style.value='Traditional'
    title.focus()
  }
}

function coachKeywords(text){
  const patterns=[
    [/شادی|زفاف|عرس|शादी/g,' wedding '],[/دفتر|کام|عمل|مكتب|ऑफिस|दफ़्तर|दफ्तर/g,' work '],
    [/رات کا کھانا|ڈنر|عشاء|डिनर|रात का खाना/g,' dinner '],[/روزمرہ|يومي|रोज़मर्रा/g,' everyday '],
    [/بارش|مطر|बारिश/g,' rain '],[/گرمی|حار|गर्मी/g,' hot '],[/سردی|بارد|सर्दी/g,' cold '],
    [/فلیٹ|مسطح|फ्लैट/g,' flat shoes '],[/لمبی آستین|أكمام طويلة|लंबी आस्तीन/g,' long sleeves '],
    [/دوسرا|أخرى|दूसरा/g," another "],
    [/بالوں|بال |شعر|बाल/g,' hair '],[/کیوں|لماذا|क्यों/g,' why ']
  ]
  // Preserve a complete localized event phrase before replacing broad keywords.
  for(const name of [...Object.keys(occasions.catalog),...Object.keys(occasions.venues)].sort((a,b)=>b.length-a.length)){
    const translated=displayPrefs.translate(name)
    if(translated!==name)text=text.replaceAll(translated,' '+name+' ')
  }
  return patterns.reduce((q,[pattern,label])=>q.replace(pattern,label),text)
}
