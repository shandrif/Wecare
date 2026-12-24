<script setup lang="ts">
// Inspira UI: Liquid Background, slowed and recoloured to mint, cream and tan. The pointer stirs it.
import ShaderCanvas from '../../src/components/inspira/ShaderCanvas.vue'
const frag = `
void main(){
  float mr=min(uRes.x,uRes.y);vec2 uv=(gl_FragCoord.xy*2.0-uRes)/mr*0.55;vec2 m=(uMouse*2.0-1.0)*uRes/mr*0.55;
  vec2 q=uv-m;float g=uOn*exp(-dot(q,q)*5.0);float r=g*1.3;uv=m+mat2(cos(r),-sin(r),sin(r),cos(r))*q;
  float d=-uTime*0.5,a=0.0;
  for(int n=0;n<6;n++){float i=float(n);a+=cos(i-d-a*uv.x);d+=sin(uv.y*i+a);}
  d+=uTime*0.5;
  float x=cos(uv.x*d*0.5+a*0.35)*0.5+0.5,y=cos(a*0.6+d*0.5)*0.5+0.5;
  vec3 mint=vec3(0.72,0.885,0.83),pale=vec3(0.90,0.955,0.925),teal=vec3(0.52,0.775,0.70),tan_=vec3(0.93,0.845,0.735);
  vec3 c=mix(mint,pale,x);c=mix(c,teal,smoothstep(0.55,1.0,y)*0.75);c=mix(c,tan_,smoothstep(0.6,1.0,1.0-y)*0.7*x);
  gl_FragColor=vec4(c+g*0.05,1.0);
}`
</script>
<template><div class="absolute inset-0 bg-[#b8e2d4]"><ShaderCanvas :frag="frag" :speed="0.6" :scale="0.6" /></div></template>
