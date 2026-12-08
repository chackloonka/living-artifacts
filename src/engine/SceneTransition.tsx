import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { artifacts } from '../artifacts/registry'
import { mulberry32 } from '../shared/random'
import { travel } from './config'
import { collection, transit } from './navigation'
import { useQuality } from './QualityContext'

const vertex = /* glsl */ `
uniform float uOut;
uniform float uIn;
uniform float uDir;
uniform float uDistance;
uniform float uTime;
uniform float uPixelRatio;
uniform vec3 uFromA;
uniform vec3 uFromB;
uniform vec3 uToA;
uniform vec3 uToB;
attribute vec4 aRand;
varying vec3 vCol;
varying float vA;

vec3 scatterDir(vec4 r){
  float a = r.x * 6.2831;
  float z = r.y * 2.0 - 1.0;
  return vec3(cos(a) * sqrt(1.0 - z * z), sin(a) * sqrt(1.0 - z * z), z * 0.6);
}

void main(){
  vec3 dir = scatterDir(aRand);
  float speed = 0.6 + aRand.z * 2.2;

  // leaving: motes shed from the rising core and linger where it passed
  float born = aRand.w * 0.85;
  float age = max(uOut - born, 0.0);
  vec3 shed = vec3(0.0, uDir * born * uDistance * 0.9, 0.0) + dir * age * speed * 1.6;
  shed.y -= uDir * age * 0.8;
  float aOut = step(born, uOut) * smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.25, 0.75, age)) * step(uOut, 0.999);

  // arriving: motes gather out of the dark into the incoming core
  float gather = clamp(uIn * 1.25 - aRand.w * 0.25, 0.0, 1.0);
  vec3 core = vec3(0.0, -uDir * uIn * uDistance, 0.0);
  vec3 come = core + dir * gather * speed * 1.4;
  float aIn = smoothstep(0.0, 0.25, gather) * (1.0 - smoothstep(0.75, 1.0, uIn)) * step(0.001, uIn);

  float useOut = step(0.0001, uOut) * (1.0 - step(0.0001, uIn));
  vec3 p = mix(come, shed, useOut);
  vA = mix(aIn, aOut, useOut) * (0.6 + 0.4 * sin(uTime * 3.0 + aRand.x * 40.0));
  vCol = useOut > 0.5 ? mix(uFromA, uFromB, aRand.y) : mix(uToA, uToB, aRand.y);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (3.0 + aRand.z * 6.0) * uPixelRatio * (10.0 / -mv.z) * step(0.003, vA);
}
`

const fragment = /* glsl */ `
varying vec3 vCol;
varying float vA;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float d = dot(c, c);
  if (d > 1.0) discard;
  float a = exp(-d * 4.5) + exp(-d * 30.0) * 0.8;
  gl_FragColor = vec4(vCol * a * vA * 1.8, 1.0);
  #include <colorspace_fragment>
}
`

/**
 * Travelling between realms: the departing core dissolves into a trail of
 * its own coloured motes; the arriving one condenses out of motes of the next
 * realm.
 */
export function SceneTransition() {
  const q = useQuality()
  const count = q.tier === 'high' ? 260 : 140
  const geometry = useMemo(() => {
    const rng = mulberry32(31)
    const g = new THREE.BufferGeometry()
    const rand = new Float32Array(count * 4).map(() => rng())
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aRand', new THREE.BufferAttribute(rand, 4))
    return g
  }, [count])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uOut: { value: 0 },
          uIn: { value: 0 },
          uDir: { value: 1 },
          uDistance: { value: travel.distance },
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uFromA: { value: new THREE.Color() },
          uFromB: { value: new THREE.Color() },
          uToA: { value: new THREE.Color() },
          uToB: { value: new THREE.Color() },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((state) => {
    const u = material.uniforms
    const travelling = !collection.isIdle
    u.uOut.value = travelling ? transit.out : 0
    u.uIn.value = travelling ? transit.in : 0
    u.uDir.value = transit.dir
    u.uTime.value = state.clock.elapsedTime
    u.uPixelRatio.value = state.gl.getPixelRatio()
    const from = artifacts[transit.from].atmosphere
    const to = artifacts[transit.to].atmosphere
    u.uFromA.value.set(from.travelColor)
    u.uFromB.value.set(from.travelColorAlt)
    u.uToA.value.set(to.travelColor)
    u.uToB.value.set(to.travelColorAlt)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={12} />
}
