// 필름 색감과 셰이더. LOOKS 숫자만 바꾸면 필터가 바뀐다
const LOOKS=[
 {name:'심야 주유소',desc:'형광등 아래 청록빛 그림자, 진한 빨강, 센 대비. 90년대 말 도심 밤 코미디 톤.',
  gain:[1.0,1.03,.97],sat:1.12,gam:1.04,con:.6,sh:[-.02,.035,.04],hi:[.035,-.012,-.035],lo:.035,top:.95,gy:.05,rd:.2,fx:[100,55,55,30,20]},
 {name:'시골 분교',desc:'누런 햇볕, 노랗게 기운 초록, 들뜬 검정. 2000년대 초 시골 드라마 톤.',
  gain:[1.07,1.01,.88],sat:.86,gam:.92,con:.22,sh:[.03,.022,.0],hi:[.03,.015,-.04],lo:.075,top:.94,gy:.45,rd:.05,fx:[100,40,35,25,25]},
 {name:'산골 괴담',desc:'푸른 달밤, 빠진 채도, 가라앉은 검정. 2000년대 초 시골 밤 코믹 호러 톤.',
  gain:[.9,.99,1.07],sat:.68,gam:1.12,con:.5,sh:[-.02,.01,.045],hi:[.05,.03,-.02],lo:.025,top:.92,gy:.1,rd:.12,fx:[100,65,45,35,30]}];
const W=[.2126,.7152,.0722], cl=x=>Math.min(1,Math.max(0,x));
function grade(c,p,k){
  let a=c.map((x,i)=>cl(x*p.gain[i])), l=a[0]*W[0]+a[1]*W[1]+a[2]*W[2];
  a=a.map(x=>cl(l+(x-l)*p.sat));
  const g=Math.max(0,a[1]-Math.max(a[0],a[2])), r=Math.max(0,a[0]-Math.max(a[1],a[2]));
  a[0]+=g*p.gy+r*p.rd; a[1]-=r*p.rd*.3;
  a=a.map(x=>{x=Math.pow(cl(x),p.gam);return x+(x*x*(3-2*x)-x)*p.con});
  l=a[0]*W[0]+a[1]*W[1]+a[2]*W[2];
  return a.map((x,i)=>{x+=p.sh[i]*(1-l)*(1-l)+p.hi[i]*l*l;x=cl(p.lo+x*(p.top-p.lo));return c[i]+(x-c[i])*k});
}
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS=`precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 crop,res;uniform float f,k,G,B,S,D,cmp,K,mir;
uniform vec3 gain,sh,hi;uniform float sat,gam,con,lo,top,gy,rd;const vec3 W=vec3(.2126,.7152,.0722);
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
vec3 tx(vec2 u){u.x=mix(u.x,1.-u.x,mir);return texture2D(t,(clamp(u,0.,1.)-.5)*crop+.5).rgb;}
vec3 grade(vec3 c){vec3 a=clamp(c*gain,0.,1.);float l=dot(a,W);a=clamp(mix(vec3(l),a,sat),0.,1.);
 float g=max(0.,a.g-max(a.r,a.b)),r=max(0.,a.r-max(a.g,a.b));a.r+=g*gy+r*rd;a.g-=r*rd*.3;
 a=pow(clamp(a,0.,1.),vec3(gam));a=mix(a,a*a*(3.-2.*a),con);l=dot(a,W);
 a+=sh*(1.-l)*(1.-l)+hi*l*l;return mix(c,clamp(lo+a*(top-lo),0.,1.),k);}
void main(){
 if(cmp>.5&&v.x<.5){gl_FragColor=vec4(v.x>.497?vec3(1.):tx(v),1.);return;}
 vec2 wv=vec2(n(vec2(f*.21,3.))-.5,n(vec2(f*.27,9.))-.5)*S*.009;
 vec2 u=(v-.5)*(1.-S*.012)+.5+wv;vec3 c=tx(u);
 float m=min(res.x,res.y);vec2 px=vec2(m)/res;
 if(K>0.){float cb=.5-.169*c.r-.331*c.g+.5*c.b,cr=.5+.5*c.r-.419*c.g-.081*c.b;
  float sk=smoothstep(.12,.05,length((vec2(cb,cr)-vec2(.42,.6))*vec2(1.,.9)))*smoothstep(.12,.3,c.g);
  if(sk>.01){vec3 s=c;float w=1.;for(int i=0;i<20;i++){float fi=float(i),r=sqrt((fi+.5)/20.)*.016,a=fi*2.39996;vec3 q=tx(u+vec2(cos(a),sin(a))*r*px);float e=dot(q-c,q-c),g=exp(-e*90.);s+=q*g;w+=g;}
   c=mix(c,s/w+vec3(.018,.012,.01)*K,sk*K*.85);}}
 if(B>0.){vec3 s=vec3(0.);float a0=h(gl_FragCoord.xy)*6.283;
  for(int i=0;i<16;i++){float fi=float(i),r=sqrt((fi+.5)/16.)*.045,a=a0+fi*2.39996;vec3 q=tx(u+vec2(cos(a),sin(a))*r*px);s+=q*smoothstep(.62,.98,max(q.r,max(q.g,q.b)));}
  c=1.-(1.-c)*(1.-clamp(s/16.*vec3(1.,.5,.32)*B*.75,0.,1.));}
 c=grade(c);float l=dot(c,W);
 vec2 gp=v*res/m*620.;float o=mod(f,997.)*17.3;
 vec3 gr=vec3(n(gp+o),n(gp*1.03+o+71.),n(gp*.97+o+153.))-.5;gr=mix(vec3(dot(gr,vec3(.3333))*1.5),gr,.35);
 c+=gr*G*.3*(1.-.65*l)*smoothstep(-.12,.2,l);
 c*=1.+(h(vec2(f,5.))-.5)*S*.06;
 vec2 q=(v-.5)*1.15;c*=1.-dot(q,q)*.42*k;
 if(D>0.){for(int i=0;i<4;i++){float e=float(i)*13.7+f;if(h(vec2(e,2.))<D*.32){vec2 d=(v-vec2(h(vec2(e,3.)),h(vec2(e,4.))))/px;
   float r=.0012+.0035*h(vec2(e,6.));float s=smoothstep(r,r*.5,length(d)*(.7+.6*n(d*700.+e)));c=mix(c,vec3(h(vec2(e,7.))>.4?.92:.04),s*.8);}}
  float z=floor(f/9.);if(h(vec2(z,11.))<D*.3){float x=h(vec2(z,12.))+(n(vec2(f*.4,v.y*3.))-.5)*.003;c+=smoothstep(.0011,.0,abs(v.x-x))*.16*n(vec2(v.y*9.,z));}}
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
