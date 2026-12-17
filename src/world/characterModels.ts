import * as THREE from 'three';
import { FACE_LAYOUT, materialParams, SKIN_TONES } from '../game/visualOverhaul';
import { ELEMENTS, ElementType, OUTFIT_VARIANTS } from '../types/game';

/**
 * Procedural multi-part 3D character models (grounded at y = 0),
 * upgraded with The 5 Sleeves character proportions, layered clothing trim,
 * and multi-part face layout.
 * Sleeve canon preserved: strictly on LEFT forearm (-X), never mirrored.
 */

export interface OperativeRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  sleeveRing: THREE.Mesh;
  sleeveMat: THREE.MeshStandardMaterial;
  torchMesh: THREE.Mesh;
  backpackLanternSlots: THREE.Group[];
  hoodMesh: THREE.Mesh;
}

export function createOperativeModel(
  element: ElementType,
  outfitVariant: number,
  hoodUp: boolean,
  skinToneIdx = 0
): OperativeRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const variant = OUTFIT_VARIANTS[outfitVariant] || OUTFIT_VARIANTS[0];
  const elemMeta = ELEMENTS[element];
  const skinEntry = SKIN_TONES[skinToneIdx] || SKIN_TONES[0];

  const coatMat = new THREE.MeshStandardMaterial({
    color: variant.baseHex,
    ...materialParams('cloth'),
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x151822,
    ...materialParams('cloth-worn'),
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x2b221c,
    ...materialParams('leather'),
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: elemMeta.hex,
    roughness: 0.45,
    metalness: 0.25,
    emissive: elemMeta.hex,
    emissiveIntensity: 0.18,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinEntry.hex,
    ...materialParams('skin'),
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x14110f,
    ...materialParams('hair'),
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x0e1017,
    ...materialParams('boot'),
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x7c8594,
    ...materialParams('metal'),
  });

  // Legs (hip at y = 0.86m -> boots grounded at y = 0)
  const makeLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.86, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.17), trouserMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.11, 0.19), leatherMat);
    kneePad.position.set(0, -0.4, 0.015);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.15), trouserMat);
    shin.position.y = -0.56;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.23), bootMat);
    boot.position.set(0, -0.76, 0.03);
    boot.castShadow = true;
    leg.add(thigh, kneePad, shin, boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso + Jacket Collar + Belt + Pouches
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.56, 0.24), coatMat);
  torso.position.y = 1.14;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.26), coatMat);
  collar.position.set(0, 1.43, -0.01);
  bodyPivot.add(collar);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.08, 0.26), leatherMat);
  belt.position.y = 0.9;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.03), metalMat);
  buckle.position.set(0, 0.9, 0.14);
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.425, 0.05, 0.255), trimMat);
  sash.position.y = 0.96;
  bodyPivot.add(belt, buckle, sash);

  // Backpack + 3 Soul Lantern hanging slots
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.16), leatherMat);
  pack.position.set(0, 1.18, -0.19);
  pack.castShadow = true;
  bodyPivot.add(pack);

  const backpackLanternSlots: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const slot = new THREE.Group();
    slot.position.set((i - 1) * 0.14, 1.02 + (i === 1 ? 0.14 : 0), -0.3);
    const cage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.16, 6),
      metalMat
    );
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfff3d6,
        emissive: 0xffe4b5,
        emissiveIntensity: 2.2,
      })
    );
    slot.add(cage, core);
    slot.visible = false;
    bodyPivot.add(slot);
    backpackLanternSlots.push(slot);
  }

  // Head + Multi-part Face Layout (FACE_LAYOUT) + Hood
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.57, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Hair cap
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.138, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCap.rotation.x = -0.2;
  headGroup.add(hairCap);

  // Eyes (white, iris, pupil), brows, nose, mouth, ears
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.35 });
  const irisMat = new THREE.MeshStandardMaterial({ color: elemMeta.hex, roughness: 0.25 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  for (const s of [-1, 1]) {
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(FACE_LAYOUT.eye.whiteR, 8, 6), whiteMat);
    eyeW.position.set(s * FACE_LAYOUT.eye.x, FACE_LAYOUT.eye.y, FACE_LAYOUT.eye.z);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(FACE_LAYOUT.eye.irisR, 8, 6), irisMat);
    iris.position.set(s * FACE_LAYOUT.eye.x, FACE_LAYOUT.eye.y, FACE_LAYOUT.eye.z + 0.012);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(FACE_LAYOUT.eye.pupilR, 6, 6), pupilMat);
    pupil.position.set(s * FACE_LAYOUT.eye.x, FACE_LAYOUT.eye.y, FACE_LAYOUT.eye.z + 0.019);
    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(FACE_LAYOUT.brow.w, FACE_LAYOUT.brow.h, 0.018),
      hairMat
    );
    brow.position.set(s * FACE_LAYOUT.brow.x, FACE_LAYOUT.brow.y, FACE_LAYOUT.brow.z);
    brow.rotation.z = s * FACE_LAYOUT.brow.tilt;
    const ear = new THREE.Mesh(new THREE.SphereGeometry(FACE_LAYOUT.ear.r, 6, 6), skinMat);
    ear.position.set(s * FACE_LAYOUT.ear.x, FACE_LAYOUT.ear.y, FACE_LAYOUT.ear.z);
    headGroup.add(eyeW, iris, pupil, brow, ear);
  }
  const nose = new THREE.Mesh(
    new THREE.BoxGeometry(FACE_LAYOUT.nose.w, FACE_LAYOUT.nose.h, 0.025),
    skinMat
  );
  nose.position.set(0, FACE_LAYOUT.nose.y, FACE_LAYOUT.nose.z);
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(FACE_LAYOUT.mouth.w, FACE_LAYOUT.mouth.h, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x6e4d43, roughness: 0.7 })
  );
  mouth.position.set(0, FACE_LAYOUT.mouth.y, FACE_LAYOUT.mouth.z);
  headGroup.add(nose, mouth);

  const hoodMesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.31), coatMat);
  hoodMesh.position.set(0, 0.03, -0.02);
  hoodMesh.visible = hoodUp;
  headGroup.add(hoodMesh);
  bodyPivot.add(headGroup);

  // LEFT ARM (-X in character space facing +Z) -> SLEEVE STRICTLY ON LEFT FOREARM
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 1.38, 0);
  const lShoulderPad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.17), leatherMat);
  lShoulderPad.position.y = -0.03;
  const lUpper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.13), coatMat);
  lUpper.position.y = -0.15;
  lUpper.castShadow = true;
  leftArm.add(lShoulderPad, lUpper);

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: elemMeta.hex,
    emissive: elemMeta.hex,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.45,
  });
  const sleeveRing = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.065, 0.25, 10), sleeveMat);
  sleeveRing.position.y = -0.39;
  leftArm.add(sleeveRing);

  const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.1, 0.095), skinMat);
  lHand.position.y = -0.55;
  leftArm.add(lHand);
  bodyPivot.add(leftArm);

  // RIGHT ARM (+X) -> Torch handheld
  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 1.38, 0);
  const rShoulderPad = lShoulderPad.clone();
  const rUpper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.13), coatMat);
  rUpper.position.y = -0.25;
  rUpper.castShadow = true;
  rightArm.add(rShoulderPad, rUpper);

  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.1, 0.095), skinMat);
  rHand.position.y = -0.55;
  rightArm.add(rHand);

  const torchMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.025, 0.2, 8),
    metalMat
  );
  torchMesh.rotation.x = Math.PI / 2;
  torchMesh.position.set(0, -0.54, 0.1);
  rightArm.add(torchMesh);
  bodyPivot.add(rightArm);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    sleeveRing,
    sleeveMat,
    torchMesh,
    backpackLanternSlots,
    hoodMesh,
  };
}

export interface FirstPersonArmRig {
  root: THREE.Group;
  leftForearm: THREE.Group;
  sleeveMat: THREE.MeshStandardMaterial;
  lanternGlowStrip: THREE.Mesh;
}

export function createFirstPersonArmRig(element: ElementType, skinToneIdx = 0): FirstPersonArmRig {
  const root = new THREE.Group();
  const elemMeta = ELEMENTS[element];
  const skinEntry = SKIN_TONES[skinToneIdx] || SKIN_TONES[0];

  // Visible LEFT forearm on bottom-left of screen (never mirrored)
  const leftForearm = new THREE.Group();
  leftForearm.position.set(-0.34, -0.28, -0.52);
  leftForearm.rotation.set(0.25, 0.25, -0.15);

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: elemMeta.hex,
    emissive: elemMeta.hex,
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.45,
  });

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.28, 10), sleeveMat);
  cuff.rotation.x = Math.PI / 2;
  leftForearm.add(cuff);

  const hand = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.06, 0.11),
    new THREE.MeshStandardMaterial({ color: skinEntry.hex, ...materialParams('skin') })
  );
  hand.position.set(0, 0, -0.18);
  leftForearm.add(hand);

  root.add(leftForearm);

  const lanternGlowStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.08),
    new THREE.MeshBasicMaterial({
      color: 0xffe4b5,
      transparent: true,
      opacity: 0.0,
      depthTest: false,
    })
  );
  lanternGlowStrip.position.set(0, -0.36, -0.45);
  root.add(lanternGlowStrip);

  return { root, leftForearm, sleeveMat, lanternGlowStrip };
}

export interface KaelRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  eyeLight: THREE.PointLight;
  eyeMat: THREE.MeshBasicMaterial;
  auraPoints: THREE.Points;
}

export function createKaelModel(): KaelRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0a090f,
    ...materialParams('cloth-worn'),
  });
  const tornMat = new THREE.MeshStandardMaterial({
    color: 0x160b10,
    ...materialParams('cloth-worn'),
  });
  const darkSleeveMat = new THREE.MeshStandardMaterial({
    color: 0x1a0308,
    emissive: 0xdc2626,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.5,
  });

  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 1.05, 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.19), darkMat);
    m.position.y = -0.525;
    m.castShadow = true;
    leg.add(m);
    return leg;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  bodyPivot.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.28), darkMat);
  torso.position.y = 1.41;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const coatTail = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.65, 7, 1, true), tornMat);
  coatTail.position.y = 0.88;
  bodyPivot.add(coatTail);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 10), darkMat);
  head.position.y = 1.92;
  head.castShadow = true;
  bodyPivot.add(head);

  const hoodCrown = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.33), tornMat);
  hoodCrown.position.set(0, 1.94, -0.02);
  bodyPivot.add(hoodCrown);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
  eyeL.position.set(-0.055, 1.94, 0.148);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
  eyeR.position.set(0.055, 1.94, 0.148);
  bodyPivot.add(eyeL, eyeR);

  const eyeLight = new THREE.PointLight(0xdc2626, 1.4, 9, 2);
  eyeLight.position.set(0, 1.94, 0.25);
  bodyPivot.add(eyeLight);

  // LEFT ARM (-X) -> Black/Red Darkness Sleeve
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.72, 0);
  const laUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.14), darkMat);
  laUpper.position.y = -0.18;
  leftArm.add(laUpper);
  const kaelSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.32, 8), darkSleeveMat);
  kaelSleeve.position.y = -0.5;
  leftArm.add(kaelSleeve);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.72, 0);
  const raMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.14), darkMat);
  raMesh.position.y = -0.34;
  rightArm.add(raMesh);
  bodyPivot.add(rightArm);

  const count = 48;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 1.1;
    pos[i * 3 + 1] = 0.3 + Math.random() * 1.9;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 1.1;
  }
  const auraGeo = new THREE.BufferGeometry();
  auraGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const auraPoints = new THREE.Points(
    auraGeo,
    new THREE.PointsMaterial({
      color: 0xb91c1c,
      size: 0.09,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
  );
  bodyPivot.add(auraPoints);

  return {
    root,
    bodyPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    eyeLight,
    eyeMat,
    auraPoints,
  };
}

export interface SurvivorRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  soulOrb: THREE.Mesh;
}

export function createSurvivorModel(variantColor: number): SurvivorRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const clothMat = new THREE.MeshStandardMaterial({
    color: variantColor,
    ...materialParams('cloth'),
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x9b7f6e,
    ...materialParams('skin'),
  });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.78, 0.18), clothMat);
  legs.position.y = 0.39;
  legs.castShadow = true;
  bodyPivot.add(legs);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.22), clothMat);
  torso.position.y = 1.05;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), skinMat);
  head.position.y = 1.46;
  head.castShadow = true;
  bodyPivot.add(head);

  const soulOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0 })
  );
  soulOrb.position.y = 1.25;
  root.add(soulOrb);

  return { root, bodyPivot, soulOrb };
}
