{
const $=i=>document.getElementById(i),app=$('app');
const RAW={name:'원본',gain:[1,1,1],sat:1,gam:1,con:0,sh:[0,0,0],hi:[0,0,0],lo:0,top:1,gy:0,rd:0,fx:[0,0,0,0,0]};
const ALL=[...LOOKS,RAW],SL=['색감','입자','빛번짐','흔들림','먼지','피부'];
const RT={'9:16':[1080,1920],'3:4':[1080,1440],'1:1':[1080,1080]};
let st={look:0,fx:LOOKS.map(l=>[...l.fx]).concat([[0,0,0,0,0]]),skin:30,ratio:'9:16',timer:0,grid:false,mode:'photo',face:'environment'};
try{const o=JSON.parse(localStorage.filmcam||'{}');if(o.fx?.length===ALL.length)st={...st,...o}}catch(_){}
const keep=()=>{try{localStorage.filmcam=JSON.stringify(st)}catch(_){}};
let tt;const toast=(t,ms=2600)=>{clearTimeout(tt);$('toast').innerHTML='';if(t){const s=document.createElement('span');s.textContent=t;$('toast').append(s);tt=setTimeout(()=>$('toast').innerHTML='',ms)}};
function engine(cv){
  const gl=cv.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return null;
  const P=gl.createProgram();
  for(const [ty,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(ty);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));gl.attachShader(P,o)}
  gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  const c={},U=n=>c[n]??=gl.getUniformLocation(P,n);
  return{load(s){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,s)},draw(sw,sh,p,fx,skin,f,mir){
    gl.viewport(0,0,cv.width,cv.height);const a=cv.width/cv.height,b=sw/sh;
    gl.uniform2f(U('crop'),b>a?a/b:1,b>a?1:b/a);gl.uniform2f(U('res'),cv.width,cv.height);
    ['k','G','B','S','D'].forEach((n,i)=>gl.uniform1f(U(n),fx[i]/100));gl.uniform1f(U('K'),skin/100);gl.uniform1f(U('mir'),mir?1:0);gl.uniform1f(U('f'),f);gl.uniform1f(U('cmp'),0);
    for(const n of ['gain','sh','hi'])gl.uniform3fv(U(n),p[n]);for(const n of ['sat','gam','con','lo','top','gy','rd'])gl.uniform1f(U(n),p[n]);
    gl.drawArrays(gl.TRIANGLES,0,3)}};
}
const cv=$('cv'),E=engine(cv),tc=document.createElement('canvas');tc.width=tc.height=124;const T=engine(tc);
// 소스: 카메라 / 앨범 사진 / 앨범 동영상
const vid=document.createElement('video');vid.playsInline=true;vid.muted=true;vid.setAttribute('playsinline','');
let src=null,cam=null,url='',img=null,low=1,fr=0,mr=null,busy=false,out=null,ac,node,dest;
const dims=()=>src==='image'?[img.width,img.height]:[vid.videoWidth,vid.videoHeight];
const mirror=()=>src==='cam'&&st.face==='user';
function size(){let [w,h]=RT[st.ratio];
  if(src==='image'||src==='video'){const [a,b]=dims(),k=Math.min(1,1920/Math.max(a,b));w=a*k;h=b*k}
  w=Math.round(w*low/2)*2;h=Math.round(h*low/2)*2;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
function frame(live){const [w,h]=dims();if(!w||!E)return false;size();if(live||src!=='image'||!img.up){E.load(src==='image'?img:vid);if(img)img.up=true}
  E.draw(w,h,ALL[st.look],st.fx[st.look],st.skin,fr,mirror());return true}
function thumbs(){const [w,h]=dims();if(!w||!T)return;T.load(src==='image'?img:vid);
  ALL.forEach((l,i)=>{T.draw(w,h,l,[st.fx[i][0],0,st.fx[i][2],0,0],0,1,mirror());$('l'+i).firstChild.getContext('2d').drawImage(tc,0,0)})}
let lastQ=-1,lastT=0,slow=0,prev=0;
function tick(now){requestAnimationFrame(tick);const q=Math.floor(now/1000*24);if(q===lastQ||!src||!$('rev').hidden)return;
  lastQ=q;if(src!=='image'&&vid.readyState<2)return;fr=(fr+1)%9000;frame();
  if(!mr&&now-lastT>1200){thumbs();lastT=now}
  // 느린 폰이면 720p로 내림
  if(src==='cam'&&!mr&&low===1){slow=now-prev>75?slow+1:Math.max(0,slow-1);if(slow>40){low=2/3;toast('폰 속도에 맞춰 720p로 낮췄어')}}
  prev=now;if(mr){const s=Math.floor((now-mr.t0)/1000);$('rec').textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`}}
function stop(){cam?.getTracks().forEach(t=>t.stop());cam=null;vid.pause();vid.srcObject=null;vid.removeAttribute('src');if(url)URL.revokeObjectURL(url);url='';src=null;img=null}
async function open(){
  if(busy)return;busy=true;stop();
  const v={facingMode:st.face,width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}};
  try{
    if(!navigator.mediaDevices)throw{name:'https'};
    try{cam=await navigator.mediaDevices.getUserMedia({video:v,audio:{echoCancellation:false,noiseSuppression:false}})}
    catch(e){if(e.name==='OverconstrainedError'||e.name==='NotFoundError'||e.name==='NotAllowedError')cam=await navigator.mediaDevices.getUserMedia({video:v});else throw e}
    vid.srcObject=new MediaStream(cam.getVideoTracks());vid.muted=true;vid.loop=false;await vid.play();src='cam';$('start').hidden=true;slow=0;
  }catch(e){stop();$('start').hidden=false;$('sm').textContent=e.name==='https'?'카메라는 https 주소에서만 켜져.':e.name==='NotAllowedError'?'카메라 권한이 막혀 있어. 폰 설정에서 이 앱(브라우저)의 카메라를 허용하고 다시 눌러줘.':'카메라를 켜지 못했어. 다른 앱이 쓰고 있는지 확인하고 다시 눌러줘.'}
  busy=false;ui();
}
$('open').onclick=open;
$('flip').onclick=()=>{st.face=st.face==='user'?'environment':'user';keep();open()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){mr?.stop()}else if(src==='cam'&&cam?.getVideoTracks()[0].readyState==='ended')open();else if(src==='cam')vid.play().catch(()=>{})});
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;stop();$('start').hidden=true;
  try{if(f.type.startsWith('image')){const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,1920/Math.max(b.width,b.height));img=document.createElement('canvas');img.width=b.width*k;img.height=b.height*k;img.getContext('2d').drawImage(b,0,0,img.width,img.height);src='image';toast('필터를 고르고 가운데 버튼을 누르면 저장할 수 있어')}
    else{url=URL.createObjectURL(f);vid.src=url;vid.muted=true;vid.loop=true;await vid.play();src='video';toast('가운데 버튼을 누르면 처음부터 끝까지 필터를 입혀')}
    lastT=0}catch(_){toast('이 파일은 못 열어. 다른 형식으로 해봐');open()}ui()};
// 촬영
const wait=ms=>new Promise(r=>setTimeout(r,ms));
$('shut').onclick=async()=>{
  if(mr){mr.stop();return}if(busy||!src)return;busy=true;
  if(src==='cam')for(let n=st.timer;n>0;n--){$('cnt').textContent=n;await wait(1000)}$('cnt').textContent='';busy=false;
  if(src==='video'||(src==='cam'&&st.mode==='video'))return record();
  if(!frame())return;$('flash').animate?.([{opacity:.8},{opacity:0}],220);
  cv.toBlob(b=>b&&review(b,'jpg'),'image/jpeg',.95)};
async function record(){
  if(!window.MediaRecorder||!cv.captureStream){toast('이 브라우저는 동영상 녹화가 안 돼');return}
  const s=cv.captureStream(24),a=cam?.getAudioTracks()[0];if(src==='cam'&&a)s.addTrack(a.clone());
  if(src==='video'){try{ac??=new AudioContext();await ac.resume();dest??=ac.createMediaStreamDestination();if(!node){node=ac.createMediaElementSource(vid);node.connect(dest)}s.addTrack(dest.stream.getAudioTracks()[0].clone())}catch(_){}
    vid.pause();vid.loop=false;vid.currentTime=0;await Promise.race([new Promise(r=>vid.addEventListener('seeked',r,{once:true})),wait(800)]);vid.muted=false}
  const type=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t)),parts=[];
  try{mr=new MediaRecorder(s,{mimeType:type,videoBitsPerSecond:14e6})}catch(_){mr=null;toast('녹화를 시작하지 못했어');return}
  mr.ondataavailable=e=>e.data.size&&parts.push(e.data);
  mr.onstop=()=>{s.getTracks().forEach(t=>t.stop());mr=null;app.classList.remove('on');$('rec').hidden=true;ui();if(src==='video'){vid.onended=null;vid.muted=true;vid.loop=true}
    review(new Blob(parts,{type:type.split(';')[0]}),type.includes('mp4')?'mp4':'webm')};
  if(src==='video')vid.onended=()=>mr?.stop();
  mr.start(1000);mr.t0=performance.now();app.classList.add('on');$('rec').hidden=false;$('shut').setAttribute('aria-label','녹화 멈추기');if(src==='video')vid.play();
}
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function review(b,ext){const d=new Date(),z=n=>String(n).padStart(2,'0');
  out=new File([b],`filmcam_${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.${ext}`,{type:b.type});out.u=URL.createObjectURL(b);
  const v=ext!=='jpg';$('ri').hidden=v;$('rv').hidden=!v;(v?$('rv'):$('ri')).src=out.u;
  $('share').hidden=ios||!navigator.canShare?.({files:[out]});$('rev').hidden=false}
async function share(){try{await navigator.share({files:[out]})}catch(e){if(e.name!=='AbortError')toast('공유가 안 됐어')}}
$('share').onclick=share;
// 아이폰은 공유 창의 '이미지 저장/비디오 저장'이 사진 앱으로 들어가는 길
$('save').onclick=()=>{if(ios&&navigator.canShare?.({files:[out]}))return share();const a=document.createElement('a');a.href=out.u;a.download=out.name;document.body.append(a);a.click();a.remove();toast('저장했어')};
$('again').onclick=()=>{$('rv').pause();$('rv').removeAttribute('src');$('ri').removeAttribute('src');URL.revokeObjectURL(out.u);out=null;$('rev').hidden=true;if(src==='cam')vid.play().catch(()=>{});else open()};
// 화면
$('looks').innerHTML=ALL.map((l,i)=>`<button id="l${i}" data-i="${i}"><canvas width="124" height="124"></canvas>${l.name}</button>`).join('');
$('adj').innerHTML=SL.map((n,i)=>`<label>${n}<input type="range" id="s${i}" data-i="${i}" min="0" max="100"><output id="o${i}"></output></label>`).join('')+'<button id="rst">기본값으로</button>';
function ui(){
  ALL.forEach((_,i)=>$('l'+i).setAttribute('aria-pressed',i===st.look));
  SL.forEach((_,i)=>{const v=i===5?st.skin:st.fx[st.look][i];$('s'+i).value=v;$('o'+i).textContent=v;$('s'+i).disabled=i===0&&ALL[st.look]===RAW});
  $('tn').textContent=st.timer||'';$('timer').setAttribute('aria-label',st.timer?`타이머 ${st.timer}초`:'타이머 꺼짐');$('ratio').textContent=st.ratio;$('grid').hidden=!st.grid||src!=='cam';$('gridb').setAttribute('aria-pressed',st.grid);
  for(const b of $('mode').children)b.setAttribute('aria-pressed',b.dataset.m===st.mode);
  const v=src==='video'||(src!=='image'&&st.mode==='video');app.classList.toggle('video',v);app.classList.toggle('sq',st.ratio!=='9:16');app.classList.toggle('fit',src==='image'||src==='video');
  $('mode').style.visibility=src==='image'||src==='video'?'hidden':'';$('shut').setAttribute('aria-label',v?'녹화 시작':'사진 찍기');keep();
}
$('looks').onclick=e=>{const b=e.target.closest('button');if(b){st.look=+b.dataset.i;ui()}};
$('adj').oninput=e=>{const i=+e.target.dataset.i;i===5?st.skin=+e.target.value:st.fx[st.look][i]=+e.target.value;ui()};
$('rst').onclick=()=>{st.fx[st.look]=[...ALL[st.look].fx];st.skin=30;ui()};
$('adjb').onclick=()=>{const o=$('adj').hidden;$('adj').hidden=!o;$('looks').hidden=o;$('adjb').setAttribute('aria-expanded',o)};
$('timer').onclick=()=>{st.timer={0:3,3:10,10:0}[st.timer];ui()};
$('ratio').onclick=()=>{const k=Object.keys(RT);st.ratio=k[(k.indexOf(st.ratio)+1)%3];ui()};
$('gridb').onclick=()=>{st.grid=!st.grid;ui()};
$('mode').onclick=e=>{if(e.target.dataset.m){st.mode=e.target.dataset.m;ui()}};
const alone=matchMedia('(display-mode:standalone)').matches||navigator.standalone;
if(!alone)$('tip').textContent=ios?'사파리 공유 버튼에서 "홈 화면에 추가"를 누르면 앱으로 설치돼.':'브라우저 메뉴에서 "홈 화면에 추가"나 "앱 설치"를 누르면 앱으로 설치돼.';
if(!E){$('sm').textContent='이 브라우저는 필터를 지원하지 않아. 크롬이나 사파리 최신 버전으로 열어줘.';$('open').hidden=true}
ui();requestAnimationFrame(tick);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
if(alone&&E)open();
}
