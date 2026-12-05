// Adapted ribbon and particle functions from Light Stream Lab; artistic, not canonical correspondences.
export const effectPatterns={
air:{name:'Air',n:[3,8],col:['#eef4ff','#a9d4ff'],par:0,
 rib:`vec4 rib(float u,float i,float n,float t,float e){float a=6.2832*i/n+u*5.+sin(u*9.+t*.4+i*1.7)*.4;float r=2.3+.45*sin(u*13.-t*.5+i*2.)+.3*e;return vec4(a,r,.26+.1*sin(u*20.+i),1.);}`,
 pat:`float pat(vec2 uv,float i,float t,float f,float e){float s=.5+.5*sin(uv.x*2.5-f*.9+i*2.);float fil=pow(abs(sin((uv.y+.1*sin(uv.x*3.+t))*12.56)),6.);return .25+.6*s*s*s+.5*fil*s;}`,
 pm:`vec4 pm(float u,vec4 s,float t,float e){return vec4(s.z+u*9.+sin(u*30.+s.x*20.+t*.4)*.3,1.2+s.w*1.8,.1+.16*s.w,.7);}`},
water:{name:'Water',n:[4,9],col:['#37e6d2','#1b46c8'],par:0,
 rib:`vec4 rib(float u,float i,float n,float t,float e){float a=6.2832*i/n+sin(u*7.+t*.6)*.9+u*3.;float r=2.4+.4*sin(u*17.-t*1.1+i)+.2*e;return vec4(a,r,.3+.1*sin(u*23.+i),1.);}`,
 pat:`float pat(vec2 uv,float i,float t,float f,float e){float w=sin(uv.x*3.-f*1.3+sin(uv.y*5.+t*.7+i)*1.6);float c=pow(1.-abs(w),6.);return .2+.5*c+.35*pow(.5+.5*sin(uv.x*1.3-f*.5+i*3.),4.);}`,
 pm:`vec4 pm(float u,vec4 s,float t,float e){return vec4(s.z+sin(u*6.+s.x*30.)*1.2,1.+s.w*1.9+.3*sin(u*40.+s.x*50.+t),.07+.2*s.w*s.w,.8);}`},
fire:{name:'Fire',n:[3,7],col:['#ffd98a','#ff7b2e'],par:0,
 rib:`vec4 rib(float u,float i,float n,float t,float e){float a=6.2832*i/n+sin(u*5.+t*.5+i)*1.1+u*2.;float r=1.7+.9*abs(sin(u*11.-t*.9+i*1.7))*(.6+e*.7);return vec4(a,r,.3+.22*sin(u*7.+i*3.),1.);}`,
 pat:`float pat(vec2 uv,float i,float t,float f,float e){float n=sin(uv.x*1.7-f*1.4+i*1.9)*.5+sin(uv.x*4.1-f*2.2+uv.y*3.+i)*.3;float pulse=pow(.5+.5*sin(uv.x*.7-f*1.1+i*2.4),3.);return .2+.5*smoothstep(-.2,.8,n)+.9*pulse;}`,
 pm:`vec4 pm(float u,vec4 s,float t,float e){return vec4(s.z+u*14.*(.3+s.w),.6+s.w*2.1,.06+.16*s.w,.55+.45*sin(t*2.+s.x*40.));}`},
duality:{name:'Duality',n:[2,6],col:['#ffcf8a','#7fb5ff'],par:1,
 rib:`vec4 rib(float u,float i,float n,float t,float e){float s=mod(i,2.)<.5?1.:-1.;float q=floor(i*.5);float a=s*u*18.85+mod(i,2.)*3.1416+q*2.094;float r=2.2+.15*q+.25*sin(u*40.-t*2.+q);return vec4(a,r,.2,1.);}`,
 pat:`float pat(vec2 uv,float i,float t,float f,float e){float rung=pow(.5+.5*sin(uv.x*4.-f*1.5),8.);float beat=.5+.5*sin(uv.x*.9-f*.8+3.1416*mod(i,2.));return .3+.5*beat+.6*rung;}`,
 pm:`vec4 pm(float u,vec4 s,float t,float e){float p=step(.5,fract(s.x*7.));return vec4((p*2.-1.)*u*18.85+(1.-p)*3.1416+s.z*.06,2.3+(s.w-.5)*.35,.07+.1*s.w,.8);}`},
geometry:{name:'Geometry',n:[3,9],col:['#bfe9ff','#e9d4ff'],par:0,
 rib:`vec4 rib(float u,float i,float n,float t,float e){float k=6.2832/n;float a=i*k+(floor(u*10.)+smoothstep(.3,.7,fract(u*10.)))*k*.5;float r=2.5+.4*sin(u*31.4+i*2.)*(.5+e);return vec4(a,r,.07,1.);}`,
 pat:`float pat(vec2 uv,float i,float t,float f,float e){float d=1.-smoothstep(.5,.55,abs(fract(uv.x*1.2-f*.4+i*.17)-.5));float nd=exp(-pow((fract(uv.x*.6+i*.31)-.5)*14.,2.));return .25+.4*d+1.2*nd;}`,
 pm:`vec4 pm(float u,vec4 s,float t,float e){float k=6.2832/6.;return vec4(floor(s.z/k)*k+sin(u*3.)*.2,s.w>.5?2.6:1.4,.07+.12*s.w,.5+.5*sin(t*.8+s.x*60.));}`}
};

