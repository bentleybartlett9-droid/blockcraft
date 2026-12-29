// How the whole picture is finished: its colours and contrast, and the light that catches the edge of people.
import * as THREE from 'three';
// Film-like contrast that keeps colours strong. It costs nothing extra: it takes the place of the step every surface already went through.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure * .86; color = ( color * ( 2.51 * color + .03 ) ) / ( color * ( 2.43 * color + .59 ) + .14 );
  float l = dot( color, vec3( .2126, .7152, .0722 ) ); color = mix( vec3( l ), color, mix( 1.06, .80, smoothstep( .32, .85, l ) ) ); color *= mix( vec3( .965, .995, 1.05 ), vec3( 1.0, 1.0, .995 ), smoothstep( .02, .55, l ) );
  return clamp( color, 0., 1. ); }`);
export const FINISH = THREE.ShaderChunk.tonemapping_pars_fragment.includes('.86') ? THREE.CustomToneMapping : THREE.ACESFilmicToneMapping;
// The light round the edge of a person: sky by day, floodlights at night.
export const RIM = { value: new THREE.Color(0.16, 0.18, 0.21) };
export const rimFor = (day, dull = 1) => day ? RIM.value.setRGB(0.17 * dull, 0.19 * dull, 0.22 * dull) : RIM.value.setRGB(0.34 * dull, 0.37 * dull, 0.43 * dull);
// Put it on a material. power: how thin the edge is.
export const rimmed = (s, k = 1, power = 3) => { s.uniforms.uRim = RIM; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;').replace('#include <opaque_fragment>', `{vec3 rn=normalize(normal);float rf=pow(1.-clamp(abs(dot(rn,normalize(vViewPosition))),0.,1.),${power.toFixed(1)}),up=.35+.65*clamp((vec4(rn,0.)*viewMatrix).y*.8+.45,0.,1.);outgoingLight+=(diffuseColor.rgb*.85+.10)*uRim*rf*up*${(k * 2.2).toFixed(2)};}\n#include <opaque_fragment>`); };
