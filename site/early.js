/* Runs before everything else: starts the big downloads right away, side by side. app.js picks them up. */
(function(){
  // name of each file and its size in bytes; written by test/pack_models.mjs
  var F=/*files*/{"person":["models/person.ab7f0ab218.bin",2959046],"full":["models/full.bdf4389fb5.bin",6439152],"lite":["models/lite.79a9f6b438.bin",2818668],"engine":["wasm/vision_wasm_internal.wasm?225bc06c0f",14665716]}/*end*/;
  var AT=52,E=window.__early={files:F,started:{}};
  /* Names hold a hash of the content, so whatever the browser has saved under a name is right, however old it is.
     Without force-cache, every publish of the site would make each phone download everything again.
     (Do not move the engine to Cache Storage: Chrome then drops its optimized copy, and each visit starts slower.) */
  E.open=function(k,cache){return fetch(F[k][0],{cache:cache||'force-cache',credentials:'same-origin',priority:'low'})};
  /* put the person network into the rest of the model file; both are stored as all first bytes, then all second bytes */
  function weave(from,to,at){for(var n=from.length,h=n+1>>1,i=0;i<h;i++){to[at+2*i]=from[i];if(h+i<n)to[at+2*i+1]=from[h+i]}}
  E.join=function(person,rest){
    var P=person.length,o=new Uint8Array(P+rest.length);
    weave(rest,o,P);o.copyWithin(0,P,P+AT);weave(person,o,AT);   // the first AT bytes go in front, the person network after them
    return o;
  };
  if(typeof document==='undefined')return;   // used by test/pack_models.mjs
  var m='full',s=E.started;try{if(JSON.parse(localStorage.getItem('posecoach_engine_v1')).model==='lite')m='lite'}catch(x){}
  s.person=E.open('person');s[m]=E.open(m);
  if(window.WebAssembly&&WebAssembly.compileStreaming)s.engine=WebAssembly.compileStreaming(E.open('engine'));
  for(var k in s)s[k].catch(function(){});
})();
