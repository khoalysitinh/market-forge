/* Cả cảnh dùng chung một hệ tọa độ (x: 0..A, y: 0 ở đáy .. 1 ở đỉnh), một mặt trời và một màu sương. */
const COMMON = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform float A,T,DAWN,OPEN,WL,MG,PX,BAND; uniform vec2 SUN,MOUSE; uniform vec3 LAMP; float sq(float x){return x*x;}
uniform float RISE[5]; uniform vec3 PLACE[3];
uniform sampler2D NOISE,RIDGE,ROCK,FAR; uniform sampler2DArray WOOD;
const float SHIFT[5]=float[5](.006,.012,.02,.03,.05);
vec4 nz(vec2 p){return texture(NOISE,p);}
vec3 haze(vec2 q){
  float near=exp(-pow(abs(q.x-SUN.x)/(.62*max(A,.9)),2.));
  vec3 night=mix(vec3(.13,.32,.36),vec3(.25,.40,.42),near), day=mix(vec3(.30,.53,.56),vec3(.97,.67,.58),near*.9);
  return mix(night,day,DAWN);
}
vec2 luv(int i,vec2 q){return vec2((q.x+MOUSE.x*SHIFT[i]+MG)/(A+2.*MG),q.y+RISE[i]+MOUSE.y*SHIFT[i]*.3);}
float crest(int i,float x){float s=clamp((x+MG)/(A+2.*MG),0.,1.)*2047.;int k=int(s);return mix(texelFetch(RIDGE,ivec2(k,i),0).r,texelFetch(RIDGE,ivec2(min(k+1,2047),i),0).r,fract(s));}
// Núi: khối, tuyết, bóng đổ dựng sẵn từ mô phỏng xói mòn; màu nắng và sương phối lại từng khung hình
vec4 peak(int i,vec2 q,float fog){
  int row=i==2?3:i; float sh=SHIFT[row]; vec2 p=vec2(q.x+MOUSE.x*sh,q.y+RISE[row]+MOUSE.y*sh*.3);
  float a=clamp((crest(row,p.x)-p.y)/PX+.5,0.,1.); if(a<=0.) return vec4(0);
  vec3 m=PLACE[i]; float n=i==2?4.:3., h=i==2?384.:256., v=clamp(1.-(p.y-WL-m.z)/m.x/(i==2?.35:.375),1./h,1.-1./h); vec2 uv=vec2((p.x-A*.5)/(m.x*(i==2?2.8:3.))+m.y,v/n);
  float d,ao,al,z=.0;
  if(i==2){d=texture(ROCK,uv).r;ao=texture(ROCK,uv+vec2(0,.25)).r;al=texture(ROCK,uv+vec2(0,.5)).r;z=texture(ROCK,uv+vec2(0,.75)).r;}
  else {d=texture(FAR,uv).r;ao=texture(FAR,uv+vec2(0,1./3.)).r;al=texture(FAR,uv+vec2(0,2./3.)).r;}
  float lamp=LAMP.z*exp(-dot(q-LAMP.xy,q-LAMP.xy)*42.);
  vec3 sky=mix(vec3(.10,.20,.25),vec3(.27,.37,.50),DAWN), sun=mix(vec3(.50,.68,.74),vec3(1.30,.70,.50),DAWN);
  vec3 c=al*(sky*ao*1.25+sun*d*(1.+lamp*.8)+vec3(.35,.60,.62)*lamp*ao*.6)*mix(vec3(.94,.98,1.05),vec3(1),smoothstep(.2,.8,al));
  c=pow(max(c,0.),vec3(.90));
  float drift=nz(vec2(q.x*.42-T*.006*(1.+float(i)*.4),q.y*.9+float(i)*.37)).x;
  float reach=min(.13,(BAND-WL)*.55), low=1.-smoothstep(WL,WL+reach,q.y+(drift-.5)*reach*1.15);
  c=mix(c,haze(q),clamp(fog+(i==2?(1.-z)*.20:0.)+low*.62,0.,1.));
  return vec4(c,a);
}
vec4 wood(int k,vec2 uv,float fog,vec2 q){       // rừng thông: kênh đỏ là phần bắt sáng
  vec4 t=texture(WOOD,vec3(uv,k)); if(t.a<.004) return vec4(0); float l=t.r/t.a;
  vec3 c=mix(mix(vec3(.012,.055,.072),vec3(.03,.085,.11),DAWN),mix(vec3(.10,.30,.33),vec3(.62,.40,.36),DAWN),l*l);
  return vec4(mix(c,haze(q),fog),t.a);
}`

export const FULLSCREEN_VERT = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}`

export const NOISE_FRAG = `#version 300 es
precision highp float; out vec4 o; uniform vec2 RES;
float h(vec2 p,float P){p=mod(p,P);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float v(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i,P),h(i+vec2(1,0),P),f.x),mix(h(i+vec2(0,1),P),h(i+1.,P),f.x),f.y);}
float w(vec2 p,float P){vec2 i=floor(p),f=fract(p);float d=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+vec2(h(i+g,P),h(i+g+57.,P))-f;d=min(d,dot(r,r));}return 1.-min(1.,sqrt(d));}
void main(){vec2 p=gl_FragCoord.xy/RES;float f=0.,a=.5;for(float P=6.;P<200.;P*=2.){f+=a*v(p*P+P,P);a*=.5;}
  float g=w(p*7.,7.)*.6+w(p*15.,15.)*.27+w(p*31.,31.)*.13; o=vec4(f,g,v(p*12.,12.),h(gl_FragCoord.xy,512.));}`

export const SCENE_FRAG = COMMON + `
out vec4 o; uniform sampler2D CANDLE; uniform float N,SEEN,BEAT;
float priceY(float x){return crest(3,x);}
float cloudN(vec2 p){vec2 q=vec2(p.x*.6-T*.0045,p.y);vec4 a=nz(q*.75);float w=nz(q*1.25+a.xy*.05+.3).y,s=nz(q*3.1-vec2(T*.004,0.)+a.x*.04).y;return a.x*.36+w*.48+s*.16;}
void main(){
  vec2 q=gl_FragCoord.xy*PX; float day=DAWN;
  // Bầu trời
  vec3 zen=mix(vec3(.018,.066,.092),vec3(.055,.185,.235),day), hz=haze(q);
  float g=smoothstep(.40,.92,q.y+(nz(vec2(q.x*.2,q.y*.5)).x-.5)*.1); hz=mix(hz,mix(vec3(.20,.40,.44),vec3(.74,.43,.41),exp(-sq((q.x-SUN.x)/(.75*max(A,.9))))),day*smoothstep(.40,.56,q.y));
  vec3 c=mix(hz*mix(.72,1.,day),zen,pow(g,mix(.5,.62,day)));
  float d=distance(q,SUN);
  c+=mix(vec3(.42,.19,.16),vec3(.50,.20,.13),day)*(exp(-d*d*mix(9.,34.,day))*.6+exp(-d*5.)*.22);
  vec2 sg=q*46., id=floor(sg); float sr=nz((id+.5)/512.).w; vec2 so=vec2(nz((id+9.5)/512.).w,nz((id+33.5)/512.).w)*.7+.15;
  c+=vec3(.95,.97,1.)*step(.86,sr)*smoothstep(.055,.0,length(fract(sg)-so))*(.35+.65*sin(T*(1.+sr*2.)+sr*90.)*.5+.3)*(1.-day)*smoothstep(.5,.75,q.y);
  float cir=smoothstep(.50,.78,nz(vec2(q.x*.22-T*.002,q.y*.95)).x)*smoothstep(.45,.7,q.y);   // mây ti mỏng
  c=mix(c,hz,cir*.34);
  float disc=smoothstep(PX*1.2,-PX*1.2,d-.058); c=mix(c,mix(vec3(1.,.60,.52),vec3(1.,.82,.72),day)*(1.02-.10*smoothstep(.0,.058,d)),disc);
  float occ=0.; vec4 l;
  l=peak(0,q,.66); c=mix(c,l.rgb,l.a);
  l=peak(1,q,.40); c=mix(c,l.rgb,l.a); occ=l.a;
  l=peak(2,q,.02); c=mix(c,l.rgb,l.a); occ=max(occ,l.a);

  // Đường giá và nến: sống núi chính là dữ liệu
  vec2 k=vec2(q.x+MOUSE.x*SHIFT[3],q.y+RISE[3]+MOUSE.y*SHIFT[3]*.3); float cs=A/N, u=k.x/A;
  float ry=priceY(k.x), sl=(priceY(k.x+.003)-priceY(k.x-.003))/.006, dl=abs(k.y-ry)/sqrt(1.+sl*sl), on=smoothstep(SEEN+.002,SEEN-.002,u);
  float tail=on*smoothstep(BEAT-.11,BEAT,u)*step(u,BEAT);
  vec3 coral=vec3(1.,.63,.64), ivory=vec3(1.,.95,.87);
  c+=coral*exp(-dl*130.)*on*(.16+.42*tail);
  c=mix(c,mix(coral,ivory,tail),smoothstep(PX*(.95+tail)+PX*.7,PX*(.95+tail)-PX*.7,dl)*on*.95);
  float bd=length(vec2((u-BEAT)*A,k.y-priceY(BEAT*A))); c+=ivory*(exp(-bd*bd*9000.)+exp(-bd*38.)*.18)*(1.-.55*day)*step(BEAT,SEEN);
  float ci=floor(k.x/cs);
  for(float j=-1.;j<2.;j++){
    float i=ci+j; vec4 b=texelFetch(CANDLE,ivec2(int(clamp(i+16.,0.,N+31.)),0),0);
    float pop=clamp((SEEN*N-i-.5)*.5,0.,1.); if(pop<=0.) continue; pop=1.-pow(1.-pop,3.);
    float hot=exp(-pow(((i+.5)/N-BEAT)/.02,2.))*step(BEAT,SEEN), mid=(b.x+b.y)*.5+hot*.010, hb=abs(b.x-b.y)*.5*pop, dx=abs(k.x-(i+.5)*cs), dy=abs(k.y-mid);
    float up=step(b.x,b.y); vec3 cc=mix(vec3(1.,.56,.59),vec3(1.,.94,.85),up);
    vec2 bx=vec2(dx-cs*.29,dy-hb); float sd=length(max(bx,0.))+min(max(bx.x,bx.y),0.);
    float wk=max(dx-max(PX*.6,cs*.035),abs(k.y-hot*.010-mix(mid,(b.z+b.w)*.5,pop))-(b.z-b.w)*.5*pop);
    float m=max(smoothstep(PX*.7,-PX*.7,sd),smoothstep(PX*.7,-PX*.5,wk));
    c+=cc*exp(-max(sd,0.)*mix(150.,70.,hot))*(.05+.22*hot*(1.-.6*day))*pop; c=mix(c,cc*(1.+hot*.08),m); occ=max(occ,m);
  }
  // Hàng thông bên kia hồ
  vec2 wuv=luv(2,q); wuv.y=q.y+RISE[3]; l=wood(0,wuv,.34+.35*nz(vec2(q.x*.5-T*.01,.2)).x,q); c=mix(c,l.rgb,l.a);

  // Biển mây che đoạn chưa mở
  float side=q.x<.84*A?-1.:1.; vec2 cp=vec2(q.x-side*OPEN*.22,q.y);
  float tall=1.-smoothstep(.9,1.3,A), n=cloudN(cp*(1.+tall*.8)), hump=mix(nz(vec2(cp.x*.33-T*.002,.7)).x,.5+(nz(vec2(cp.x*.9-T*.003,.7)).x-.5)*.35,tall), cov=(smoothstep(mix(.56,.44,tall)*A,mix(.74,.92,tall)*A,cp.x+(n-.5)*mix(.24*min(A,1.),.34,tall))+.35*tall*smoothstep(.45*A,.95*A,cp.x)*(1.-OPEN))*smoothstep(BAND+.06+.05*(1.-smoothstep(.9,1.3,A)),BAND-.13,q.y-(hump-.47)*.38);
  float den=smoothstep(.0,.27,cov*1.35+n-.98-OPEN*1.35);
  if(den>.002){
    float n2=cloudN(cp*(1.+tall*.8)+vec2(.030,.040)), lit=clamp((n-n2)*3.0+.40+(q.y-BAND+.12)*1.5,0.,1.);
    vec3 cl=mix(mix(vec3(.060,.185,.225),vec3(.34,.42,.47),day),mix(vec3(.50,.73,.74),vec3(1.,.82,.74),day),lit*lit*(3.-2.*lit));
    cl=mix(cl,haze(q),smoothstep(WL+.16,WL,q.y)*.6);
    c=mix(c,cl,den); occ=max(occ,den);
  }
  // Sương nằm sát mặt hồ nối chân núi với nước
  float m=nz(vec2(q.x*.5-T*.008,q.y*1.6)).x; c=mix(c,haze(q),exp(-sq((q.y-WL-.015)/(.028+.05*m)))*.62);
  o=vec4(c+(nz(gl_FragCoord.xy/512.).w-.5)/255.,occ);
}`

export const FINAL_FRAG = COMMON + `
out vec4 o; uniform sampler2D SC; uniform vec3 TREE; uniform vec4 TITLE,FOOT;
// Làm tối nhẹ phần nền sau khối chữ để chữ luôn đủ tương phản
float copyShade(vec2 q,vec4 box){vec2 e=max(abs(q-box.xy)-box.zw,0.); return exp(-dot(e,e)*90.);}
void main(){
  vec2 q=gl_FragCoord.xy*PX; vec3 c;
  if(q.y>=WL){ c=texture(SC,vec2(q.x/A,q.y)).rgb; }
  else {
    // Mặt hồ soi lại chính cảnh phía trên
    float d=(WL-q.y)/WL, per=1./(d+.10); vec2 w=vec2((q.x-.5*A)*per*.17,per*.62);
    float a=nz(w*vec2(.9,1.)+vec2(T*.008,T*.022)).x-.47, b=nz(w*vec2(2.2,2.6)-vec2(T*.013,-T*.03)).x-.47;
    vec2 r=vec2(q.x+(a+b*.6)*.07*(d+.08),WL+(WL-q.y)*1.75+(a*.5+b)*.22*(d*.8+.05)); r.y=max(r.y,WL+.002);
    vec4 s=textureLod(SC,vec2(r.x/A,min(r.y,.995)),d*1.6); c=s.rgb;
    c=mix(c*mix(.80,.88,DAWN),mix(vec3(.02,.085,.11),vec3(.07,.17,.22),DAWN),d*.55);
    float ln=per*9.+a*5., fw=fwidth(ln), tr=abs(fract(ln)-.5)*2.; c+=haze(q)*(1.-smoothstep(.10,.10+fw*2.,tr))*smoothstep(.05,.22,b+.06)*.22*smoothstep(.9,.3,fw);
    float gl=smoothstep(.12,.24,b+a*.4)*exp(-sq((q.x-SUN.x)/(.10+d*.16))); c+=mix(vec3(.30,.36,.36),vec3(1.,.66,.52),DAWN)*gl*mix(.25,.9,DAWN);
    c=mix(c,haze(q),exp(-d*17.)*.55);
  }
  vec4 l; vec2 bu=luv(4,q); float sw=(nz(vec2(q.x*.7-T*.03,.4)).x-.5);
  l=wood(1,bu+vec2(sw*.004*smoothstep(.0,.3,q.y),0.),.04,q); c=mix(c,l.rgb,l.a);
  // Cây hoa: ngọn lay nhiều hơn gốc
  vec2 tp=vec2(q.x+MOUSE.x*SHIFT[4]-TREE.x,bu.y-TREE.y)/TREE.z; float hgt=clamp(tp.y,0.,1.);
  float gust=nz(vec2(tp.x*.22-T*.035,tp.y*.2+T*.01)).x-.5, fl=nz(vec2(tp.x*1.6-T*.09,tp.y*1.6)).x-.5;
  vec4 t=texture(WOOD,vec3(bu+vec2(gust*.075+fl*.012,fl*.008)*hgt*hgt*TREE.z*vec2(1./(A+2.*MG),1.),2));
  if(t.a>.004){ vec3 tc=t.rgb/t.a; tc*=mix(vec3(.80,.92,.95),mix(vec3(1.45,.72,.62),vec3(1.10,.98,.94),smoothstep(.0,.07,tp.y)),DAWN); tc=mix(tc,haze(q),.05+.12*(1.-hgt)); c=mix(c,tc,t.a); }
  // Sương mỏng trên bờ, quầng sáng, viền tối
  float gm=nz(vec2(q.x*.45-T*.012,q.y*1.3+.6)).x; c=mix(c,haze(q),smoothstep(.45,.85,gm)*exp(-sq((q.y-.17)/.09))*.30*smoothstep(.32,.55,q.x/A));
  vec2 su=vec2(q.x/A,max(q.y,WL)); vec3 bl=textureLod(SC,su,3.).rgb*.55+textureLod(SC,su,4.2).rgb*.45; c+=min(max(bl-.42,0.),.35)*mix(.25,.20,DAWN);
  vec2 vq=(q-vec2(.5*A,.55))/vec2(.5*A,.6); c*=1.-.30*smoothstep(.55,1.75,dot(vq,vq));
  c*=(1.-mix(.12,.30,DAWN)*copyShade(q,TITLE))*(1.-mix(.35,.62,DAWN)*copyShade(q,FOOT));
  o=vec4(c+(nz(gl_FragCoord.xy/512.).w-.5)*.016,1);
}`

export const PARTICLE_VERT = `#version 300 es
precision highp float; uniform float A,T,DAWN,WL,HPX,KIND,AGE,FLY,BAND; uniform vec3 TREE; out float a; out vec4 s;
float h(float n){return fract(sin(n*91.7+3.1)*43758.5453);}
void main(){float i=float(gl_VertexID),r=h(i),r2=h(i+50.),r3=h(i+90.);vec2 p;float z;
  if(KIND<.5){ // đàn chim
    float row=ceil(i/2.),sd=mod(i,2.)*2.-1.,f=FLY; vec2 lead=mix(vec2(mod(T*.016,1.5)*A-.2*A,BAND+.05+.02*sin(T*.3)),vec2(.80*A-f*.055*A,BAND-.04+f*.022),step(.001,f));
    p=lead+vec2(-row*.017*(f>0.?-1.:1.),sd*row*.0075)+vec2(sin(T*.8+i),cos(T*.7+i*2.))*.003; z=.017*(1.-row*.03); a=.75*(f>0.?smoothstep(0.,1.5,f)*smoothstep(13.,10.,f):1.); s=vec4(sin(T*7.+r*6.),0,0,0);
  } else if(KIND<1.5){ // cánh hoa
    float l=fract(r+T*(.022+r2*.026)); p=TREE.xy+vec2((r2-.5)*TREE.z*.9,TREE.z*(.45+r3*.45)); p+=vec2(-l*A*(.25+r3*.55)-sin(l*9.+i)*.02,-l*(.10+r2*.26)+sin(l*13.+i*2.)*.018); z=.0085+r2*.007; a=smoothstep(0.,.12,l)*smoothstep(1.,.75,l)*.95; s=vec4(T*(.8+r)+i,abs(sin(T*1.5+i*1.7))*.7+.25,step(.45,r3),0);
  } else { // đom đóm
    p=vec2(r*A+sin(T*.23+i)*.02,.02+r2*.24+cos(T*.31+i*2.)*.012); z=.028; a=pow(.5+.5*sin(T*(.8+r3)+i*3.),4.)*.8*(1.-DAWN*.55); s=vec4(0);
  }
  a*=smoothstep(1.5,3.5,AGE); gl_Position=vec4(p.x/A*2.-1.,p.y*2.-1.,0,1); gl_PointSize=max(z*HPX,4.);
}`
export const PARTICLE_FRAG = `#version 300 es
precision highp float; in float a; in vec4 s; out vec4 o; uniform float KIND,DAWN;
void main(){vec2 p=gl_PointCoord*2.-1.;float m;vec3 c;
  if(KIND<.5){float x=abs(p.x),y=-p.y-(s.x*.42*x-.30*x*(1.-x)*2.+.05),w=.055+.09*(1.-x);m=smoothstep(w+.09,w,abs(y))*step(x,.96);c=mix(vec3(.80,.93,.92),vec3(.10,.20,.25),DAWN*.8);}
  else if(KIND<1.5){float k=cos(s.x),n=sin(s.x);p=mat2(k,-n,n,k)*p;p.y/=s.y;float r=length(p*vec2(1.,1.5+p.x*.5));m=smoothstep(.95,.75,r);c=mix(vec3(.62,.88,.87),vec3(1.,.62,.66),s.z)*(.75+.3*s.y);}
  else {float r=length(p);m=exp(-r*r*60.)+exp(-r*r*7.)*.28*(1.-r);m=max(m,0.);c=vec3(1.,.84,.60);}
  m*=a; o=KIND>1.5?vec4(c*m,0.):vec4(c*m,m);
}`
