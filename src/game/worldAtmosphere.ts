import * as THREE from 'three';

/**
 * World Atmosphere Rig adapted from The 5 Sleeves (Three.js):
 * - Procedural starfield dome + crescent-tinted night moon
 * - Wind-spoke drifting leaf/mote field reacting to live wind angle & strength
 * - Distant Spirit Tower rising violet motes on the Spirit bearing
 */

export function atmosphereHash(n: number): number {
  let x = (Math.imul(n | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

export interface WorldAtmosphereRig {
  group: THREE.Group;
  starPoints: THREE.Points;
  moonMesh: THREE.Mesh;
  windLeafPoints: THREE.Points;
  spiritMotePoints: THREE.Points;
  update: (
    dt: number,
    elapsed: number,
    windAngleRad: number,
    windStrength: number,
    cloudDip: number,
    particleMult: number
  ) => void;
  dispose: () => void;
}

export function createWorldAtmosphere(): WorldAtmosphereRig {
  const group = new THREE.Group();

  // 1. Night Sky Starfield Dome (never culled by fog)
  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = atmosphereHash(i * 7 + 1) * Math.PI * 2;
    const phi = Math.acos(0.15 + atmosphereHash(i * 11 + 3) * 0.85); // upper hemisphere
    const r = 240;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xcbd5e1,
    size: 1.35,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.72,
    fog: false,
    depthWrite: false,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  group.add(starPoints);

  // 2. Pale Night Moon Disc
  const moonGeo = new THREE.CircleGeometry(10, 24);
  const moonMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.85,
    fog: false,
    depthWrite: false,
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(110, 145, -135);
  moonMesh.lookAt(0, 0, 0);
  group.add(moonMesh);

  // 3. Wind-Spoke Drifting Leaves & Night Motes
  const leafCount = 180;
  const leafPos = new Float32Array(leafCount * 3);
  for (let i = 0; i < leafCount; i++) {
    leafPos[i * 3] = (atmosphereHash(i * 31 + 5) * 2 - 1) * 58;
    leafPos[i * 3 + 1] = atmosphereHash(i * 37 + 9) * 8;
    leafPos[i * 3 + 2] = (atmosphereHash(i * 41 + 13) * 2 - 1) * 58;
  }
  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
  const leafMat = new THREE.PointsMaterial({
    color: 0x34d399,
    size: 0.14,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const windLeafPoints = new THREE.Points(leafGeo, leafMat);
  group.add(windLeafPoints);

  // 4. Spirit Tower Rising Violet Motes (around distant Spirit Tower bearing)
  const moteCount = 60;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = -175 + (atmosphereHash(i * 19 + 2) - 0.5) * 24;
    motePos[i * 3 + 1] = atmosphereHash(i * 23 + 7) * 65;
    motePos[i * 3 + 2] = -145 + (atmosphereHash(i * 29 + 11) - 0.5) * 24;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xc4b5fd,
    size: 0.8,
    transparent: true,
    opacity: 0.55,
    fog: false,
    depthWrite: false,
  });
  const spiritMotePoints = new THREE.Points(moteGeo, moteMat);
  group.add(spiritMotePoints);

  return {
    group,
    starPoints,
    moonMesh,
    windLeafPoints,
    spiritMotePoints,
    update: (dt, elapsed, windAngleRad, windStrength, cloudDip, particleMult) => {
      moonMat.opacity = 0.45 + cloudDip * 0.42;
      const activeLeaves = Math.floor(leafCount * Math.max(0.25, Math.min(1, particleMult)));
      const arr = leafGeo.attributes.position.array as Float32Array;
      const vx = Math.cos(windAngleRad) * (1.2 + windStrength * 3.4);
      const vz = Math.sin(windAngleRad) * (1.2 + windStrength * 3.4);

      for (let i = 0; i < activeLeaves; i++) {
        const o = i * 3;
        const sway = Math.sin(elapsed * 1.6 + i * 1.31) * 0.65;
        arr[o] += (vx + sway) * dt;
        arr[o + 1] -= (0.28 + 0.25 * Math.sin(i)) * dt;
        arr[o + 2] += (vz + sway * 0.5) * dt;
        if (arr[o + 1] < 0.05) arr[o + 1] += 7.9;
        if (arr[o] > 58) arr[o] -= 116;
        else if (arr[o] < -58) arr[o] += 116;
        if (arr[o + 2] > 58) arr[o + 2] -= 116;
        else if (arr[o + 2] < -58) arr[o + 2] += 116;
      }
      leafGeo.attributes.position.needsUpdate = true;

      // Rising Spirit Tower motes
      const mArr = moteGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < moteCount; i++) {
        const o = i * 3;
        mArr[o + 1] += 2.2 * dt;
        if (mArr[o + 1] > 72) mArr[o + 1] = 8;
      }
      moteGeo.attributes.position.needsUpdate = true;
    },
    dispose: () => {
      starGeo.dispose();
      starMat.dispose();
      moonGeo.dispose();
      moonMat.dispose();
      leafGeo.dispose();
      leafMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
    },
  };
}
