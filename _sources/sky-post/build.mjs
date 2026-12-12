import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const read=path=>readFileSync(path,'utf8')
const {outputFiles:[script]}=await build({entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',minify:true,legalComments:'none'})
const css=read('src/style.css').replace(/@file\((.*?)\)/g,(_,file)=>'url(data:font/woff2;base64,'+readFileSync('node_modules/@fontsource/'+file+'.woff2').toString('base64')+')')
const licenses=['three','@fontsource/fraunces','@fontsource/nunito'].map(pkg=>read('node_modules/'+pkg+'/LICENSE')).join('\n')
writeFileSync('index.html',read('src/shell.html').replace('/*styles*/',()=>css).replace('/*bundle*/',()=>script.text.replace(/<\/script/gi,'<\\/script'))+'\n<!-- '+licenses+' -->')
