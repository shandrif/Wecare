<script setup lang="ts">
// Inspira UI: Ribbon Background in HM teal, a little lighter and darker, so near-black text stays readable on every ribbon. The ribbons bow away from the pointer.
import ShaderCanvas from './ShaderCanvas.vue'
const frag = `
vec3 rib(int i){if(i==0)return vec3(0.475,0.730,0.652);if(i==1)return vec3(0.518,0.776,0.698);if(i==2)return vec3(0.570,0.805,0.735);if(i==3)return vec3(0.625,0.835,0.772);return vec3(0.680,0.862,0.808);}
void main(){
  float asp=uRes.x/uRes.y;vec2 uv=gl_FragCoord.xy/uRes;uv.x*=asp;vec2 m=vec2(uMouse.x*asp,uMouse.y),ce=vec2(0.5*asp,0.5);
  vec2 q=uv-m;uv.y+=uOn*0.30*q.y*exp(-dot(q,q)*7.0);
  float an=-0.32;uv=mat2(cos(an),-sin(an),sin(an),cos(an))*(uv-ce)+ce;
  float t=uTime*0.25;vec3 col=vec3(0.518,0.776,0.698);float px=1.5/uRes.y;
  for(int i=0;i<5;i++){
    float k=float(i),dep=(5.0-k)/5.0;
    float ln=0.5+0.3*sin(3.0*t+2.0*uv.x+0.3*k)*sin(2.0*t+uv.x);
    float w=2.3*(0.14+0.12*sin(1.5*t+sin(0.5*t)*1.5*uv.x+k)*sin(0.5*t+0.5*uv.x));
    float sp=0.55*sin(t+2.0*uv.x)*dep;
    float ds=abs(uv.y-ln+sp)-w*dep*0.5;
    col*=mix(0.86,1.0,1.0-exp(-(12.0/(abs(sp)+0.1))*max(ds,0.0)));
    col=mix(rib(i),col,smoothstep(-px,px,ds));
  }
  gl_FragColor=vec4(col,1.0);
}`
</script>
<template><div class="absolute inset-0 bg-accent"><ShaderCanvas :frag="frag" :speed="0.5" /></div></template>
