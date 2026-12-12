const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const [P,DEMO,OUT]=process.argv.slice(2);
const demo=JSON.parse(fs.readFileSync(DEMO)).content.files;
const libs=demo['components/lib/react.production.min.js']+'\n'+demo['components/lib/react-dom.production.min.js'];
const tok=fs.readFileSync(P+'/tokens.css','utf8'), css=fs.readFileSync(P+'/components/bundle.css','utf8'), js=fs.readFileSync(P+'/components/bundle.js','utf8');
const comps=process.argv[5].split(',');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1520,height:400}});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
for(const th of ['light','dark'])for(const c of comps){
 let pv=fs.readFileSync(`${P}/components/${c}/preview.html`,'utf8');
 const imports=(css.match(/^@import[^;]+;/gm)||[]).join('\n'), rules=css.replace(/^@import[^;]+;\s*/gm,'');
 const head=`<style>${imports}\n${tok}\n${rules}</style><script>${libs}<\/script><script>${js}<\/script>`;
 pv=pv.replace(/<(link|script)\b[^>]*(tokens\.css|bundle\.css|\/lib\/react[^"]*|bundle\.js)"[^>]*>(<\/script>)?/g,'');
 pv=pv.replace(/<html\b[^>]*>/,()=>`<html lang="pt-BR" data-theme="${th}">`).replace('</head>',()=>head+'</head>');
 await pg.setContent(pv,{waitUntil:'networkidle'});await pg.waitForTimeout(150);
 await pg.screenshot({path:`${OUT}/${th}-${c}.png`,fullPage:true});}
console.log('errors',errs);await b.close();})();
