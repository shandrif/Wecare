<script setup lang="ts">
// Inspira UI: Silk Background, recoloured to latte. The cloth is pushed aside under the pointer.
import ShaderCanvas from '../../src/components/inspira/ShaderCanvas.vue'
const frag = `
float noise(vec2 p){return smoothstep(-0.5,0.9,sin((p.x-p.y)*555.0)*sin(p.y*1444.0))-0.4;}
float fabric(vec2 p){mat2 m=mat2(1.6,1.2,-1.2,1.6);float f=0.4*noise(p);p=m*p;f+=0.3*noise(p);p=m*p;f+=0.2*noise(p);return f+0.1*noise(m*p);}
float silk(vec2 uv,float t){float s=sin(5.0*(uv.x+uv.y+cos(2.0*uv.x+5.0*uv.y))+sin(12.0*(uv.x+uv.y))-t);s=0.7+0.3*(s*s*0.5+s);s*=0.985+0.07*fabric(uv*min(uRes.x,uRes.y)*0.0006);return s*0.9+0.1;}
void main(){
  float mr=min(uRes.x,uRes.y);vec2 uv=gl_FragCoord.xy/mr*0.62;vec2 m=uMouse*uRes/mr*0.62;
  uv.y+=0.03*sin(8.0*uv.x-uTime);
  vec2 d=uv-m;uv+=d*uOn*0.55*exp(-dot(d,d)*22.0);
  float s=clamp(silk(uv,uTime),0.0,1.0);
  vec3 lo=vec3(0.78,0.65,0.48),mid=vec3(0.875,0.77,0.63),hi=vec3(0.975,0.925,0.855);
  gl_FragColor=vec4(s<0.6?mix(lo,mid,smoothstep(0.15,0.6,s)):mix(mid,hi,smoothstep(0.6,1.05,s)),1.0);
}`
</script>
<template><div class="absolute inset-0 bg-tan"><ShaderCanvas :frag="frag" :speed="0.55" /></div></template>
