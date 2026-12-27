// Run from the source folder with Node. No hosted assets or build dependencies.
const fs=require('node:fs')
const read=f=>fs.readFileSync(f,'utf8')
const style=read('style.css').replace('url(pieces.jpg)','url(data:image/jpeg;base64,'+fs.readFileSync('pieces.jpg').toString('base64')+')')
let scripts=''
const html=read('index.html')
  .replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g,'')
  .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+style+'</style>')
  .replace(/<script defer src="([\w.-]+)\?v=[\d.]+"><\/script>/g,(_,f)=>{
    scripts+='<script>'+read(f)+'</script>\n'
    return ''
  })
  .replace('href="./"','href="#"')
  .replace('</body>',()=>scripts+'</body>')
if(html.includes('<script defer src='))throw Error('Unbundled script')
fs.writeFileSync('../Fit-Raho.html',html)
