// Draws the exercise button icons from the 3D figure and saves them to site/icons.
// Run again after changing the figure or adding an exercise: node test/make_icons.cjs
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../site'),out=path.join(root,'icons');
const srv=http.createServer((q,r)=>{if(q.url==='/'){r.setHeader('content-type','text/html');return r.end('<!doctype html>')}
  fs.readFile(path.join(root,q.url),(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(d)})}).listen(0,async()=>{
  const b=await chromium.launch(),p=await b.newPage();await p.goto(`http://localhost:${srv.address().port}/`);
  fs.mkdirSync(out,{recursive:true});
  for(const [th,dark] of [['dark',true],['light',false]]){
    const I=await p.evaluate(async d=>(await import('/figure.js')).icons(d),dark);
    for(const k in I)fs.writeFileSync(path.join(out,`${k}-${th}.webp`),Buffer.from(I[k].split(',')[1],'base64'));
  }
  await b.close();srv.close();
});
