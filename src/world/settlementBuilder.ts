import * as THREE from 'three';
import { buildingKitPlan, materialParams } from '../game/visualOverhaul';
import { SeededRNG } from '../systems/rng';
import { HidingType } from '../types/game';
import { ProceduralTextureSet } from './proceduralTextures';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  blocksSight: boolean;
  blocksMove: boolean;
  isIndoorWall?: boolean;
  doorId?: string;
}

export interface DoorEntity {
  id: string;
  pivot: THREE.Group;
  collider: BoxCollider;
  pos: THREE.Vector3;
  closedRotY: number;
  openRotY: number;
  isOpen: boolean;
  isGate: boolean;
}

export interface HidingSpot {
  id: string;
  type: HidingType;
  label: string;
  riskText: string;
  pos: THREE.Vector3;
  peekPos: THREE.Vector3;
  peekYaw: number;
  isIndoors: boolean;
  allowMultipleLanterns: boolean; // wardrobes max 1 lantern
  mesh?: THREE.Object3D;
  expiresAt?: number; // for Earth cover
}

export interface SoulLanternEntity {
  id: string;
  homePos: THREE.Vector3;
  pos: THREE.Vector3;
  state: 'plinth' | 'carried' | 'dropped' | 'banked';
  group: THREE.Group;
  light: THREE.PointLight | null;
}

export interface RelayEntity {
  id: string;
  pos: THREE.Vector3;
  restored: boolean;
  group: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight;
  linkedLampLights: THREE.PointLight[];
}

export interface MarketLootSpot {
  id: string;
  pos: THREE.Vector3;
  searched: boolean;
  reward: 'signalTonic' | 'quietCloth';
  mesh: THREE.Group;
}

export interface KnockProp {
  id: string;
  pos: THREE.Vector3;
  knocked: boolean;
  mesh: THREE.Group;
}

export interface BurnBarrier {
  id: string;
  pos: THREE.Vector3;
  burned: boolean;
  mesh: THREE.Group;
  collider: BoxCollider;
}

export interface MistPatch {
  pos: THREE.Vector3;
  radius: number;
  mesh: THREE.Mesh;
}

export interface GrassPatch {
  pos: THREE.Vector3;
  radius: number;
}

export interface IndoorZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  name: string;
}

export interface SettlementWorld {
  root: THREE.Group;
  colliders: BoxCollider[];
  doors: DoorEntity[];
  hidingSpots: HidingSpot[];
  lanterns: SoulLanternEntity[];
  relays: RelayEntity[];
  marketLoots: MarketLootSpot[];
  knockProps: KnockProp[];
  burnBarriers: BurnBarrier[];
  mistPatches: MistPatch[];
  grassPatches: GrassPatch[];
  indoorZones: IndoorZone[];
  pondZone: { x: number; z: number; radius: number };
  havenPos: THREE.Vector3;
  havenRadius: number;
  havenLight: THREE.PointLight;
  havenRingMesh: THREE.Mesh;
  windmillBlades: THREE.Group;
  windmillLeverPos: THREE.Vector3;
  windmillUsed: boolean;
  windmillActiveTimer: number;
  watchLadderBottom: THREE.Vector3;
  watchLadderTop: THREE.Vector3;
  survivorASpawn: THREE.Vector3;
  survivorBSpawn: THREE.Vector3;
  kaelSpawn: THREE.Vector3;
  patrolPoints: THREE.Vector3[];
  flickerLamps: THREE.PointLight[];
  windBanners: THREE.Mesh[];
  grassInstanced: THREE.InstancedMesh | null;
  dustPoints: THREE.Points;
  dispose: () => void;
}

interface BuildingSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  rotY: number; // 0, PI/2, PI, -PI/2 (door faces local +Z)
  enterable: boolean;
  kind: 'house' | 'infirmary' | 'storehouse' | 'forge' | 'relay';
}

export function buildWindSettlement(
  seed: string,
  textures: ProceduralTextureSet,
  grassDensityMult: number
): SettlementWorld {
  const rng = new SeededRNG(seed);
  const root = new THREE.Group();

  const colliders: BoxCollider[] = [];
  const doors: DoorEntity[] = [];
  const hidingSpots: HidingSpot[] = [];
  const lanterns: SoulLanternEntity[] = [];
  const relays: RelayEntity[] = [];
  const marketLoots: MarketLootSpot[] = [];
  const knockProps: KnockProp[] = [];
  const burnBarriers: BurnBarrier[] = [];
  const mistPatches: MistPatch[] = [];
  const grassPatches: GrassPatch[] = [];
  const indoorZones: IndoorZone[] = [];
  const flickerLamps: THREE.PointLight[] = [];
  const windBanners: THREE.Mesh[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Shared PBR Materials (calibrated via visualOverhaul materialParams)
  const grassGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.groundGrass,
      ...materialParams('ground'),
    })
  );
  const cobbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.cobbleRoad,
      ...materialParams('stone'),
      flatShading: false,
    })
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.plasterWall,
      ...materialParams('plaster'),
    })
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.timberPlank,
      ...materialParams('wood'),
    })
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x291f18,
      ...materialParams('wood-dark'),
    })
  );
  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.roofSlate,
      ...materialParams('roof'),
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c212c,
      ...materialParams('metal'),
    })
  );
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a313d,
      ...materialParams('stone'),
    })
  );
  const glassWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x1e293b,
      emissiveIntensity: 0.25,
      ...materialParams('glass-lit'),
    })
  );
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.windBanner,
      ...materialParams('cloth'),
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.2,
    })
  );

  // 1. Extended Ground (240x240 so playable 140x140 never floats in void)
  const groundMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(240, 240)), grassGroundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  // Spoke road (north-south) + cross road (east-west) + central plaza circle
  const spokeRoad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8, 134)), cobbleMat);
  spokeRoad.rotation.x = -Math.PI / 2;
  spokeRoad.position.set(0, 0.02, 4);
  spokeRoad.receiveShadow = true;
  root.add(spokeRoad);

  const crossRoad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(118, 7)), cobbleMat);
  crossRoad.rotation.x = -Math.PI / 2;
  crossRoad.position.set(0, 0.022, 0);
  crossRoad.receiveShadow = true;
  root.add(crossRoad);

  const plazaDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(14, 24)), cobbleMat);
  plazaDisc.rotation.x = -Math.PI / 2;
  plazaDisc.position.set(0, 0.025, 0);
  plazaDisc.receiveShadow = true;
  root.add(plazaDisc);

  // Central Plaza Well + Torn Wind Banner Pole
  const wellGroup = new THREE.Group();
  const wellBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.55, 1.0, 12)), stoneMat);
  wellBase.position.y = 0.5;
  wellBase.castShadow = true;
  wellBase.receiveShadow = true;
  const wellRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.8, 1.1, 8)), roofMat);
  wellRoof.position.y = 2.65;
  const wellPostL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.2, 0.14)), woodMat);
  wellPostL.position.set(-1.1, 1.1, 0);
  const wellPostR = wellPostL.clone();
  wellPostR.position.set(1.1, 1.1, 0);
  wellGroup.add(wellBase, wellRoof, wellPostL, wellPostR);
  root.add(wellGroup);
  colliders.push({
    minX: -1.5,
    maxX: 1.5,
    minZ: -1.5,
    maxZ: 1.5,
    minY: 0,
    maxY: 2.5,
    blocksMove: true,
    blocksSight: false,
  });

  // Banner pole beside well
  const bannerPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8)), woodMat);
  bannerPole.position.set(4.5, 2.6, -4.5);
  bannerPole.castShadow = true;
  root.add(bannerPole);
  const plazaBanner = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.1, 2.2, 2, 4)), bannerMat);
  plazaBanner.position.set(5.1, 3.8, -4.5);
  root.add(plazaBanner);
  windBanners.push(plazaBanner);

  // 2. DISTANT LANDMARKS (Never culled, outside fog)
  // Wind Tower along Wind spoke (0 deg, Z = -210) with dead lantern ring
  const windTowerGroup = new THREE.Group();
  windTowerGroup.position.set(0, 0, -210);
  const wtMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x101822, fog: false }));
  const wtBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 7.5, 58, 8)), wtMat);
  wtBody.position.y = 29;
  const wtCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(6.5, 10, 8)), wtMat);
  wtCap.position.y = 63;
  const deadLanternRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.8, 0.45, 6, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x1f2937, fog: false }))
  );
  deadLanternRing.rotation.x = Math.PI / 2;
  deadLanternRing.position.y = 54;
  windTowerGroup.add(wtBody, wtCap, deadLanternRing);
  root.add(windTowerGroup);

  // Spirit Tower faint white/purple glow on another bearing (X = -175, Z = -145)
  const spiritTowerGroup = new THREE.Group();
  spiritTowerGroup.position.set(-175, 0, -145);
  const stBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 6.2, 52, 8)), wtMat);
  stBody.position.y = 26;
  const stBeacon = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(3.2, 10, 10)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xc4b5fd, fog: false }))
  );
  stBeacon.position.y = 54;
  spiritTowerGroup.add(stBody, stBeacon);
  root.add(spiritTowerGroup);

  // 3. SETTLEMENT GATE & EXTRACTION HAVEN (south spoke entrance)
  const havenPos = new THREE.Vector3(0, 0, 56);
  const havenRadius = 4.0;

  const gatePostGeo = trackGeo(new THREE.BoxGeometry(0.9, 4.4, 0.9));
  const gateL = new THREE.Mesh(gatePostGeo, stoneMat);
  gateL.position.set(-4.6, 2.2, 64);
  const gateR = gateL.clone();
  gateR.position.set(4.6, 2.2, 64);
  const gateBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 0.7, 0.9)), woodMat);
  gateBeam.position.set(0, 4.2, 64);
  root.add(gateL, gateR, gateBeam);

  // Haven Lantern Post + Warm Lit Circle
  const havenPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 3.2, 8)), darkMetalMat);
  havenPost.position.set(2.4, 1.6, 56);
  const havenOrb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.24, 10, 10)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffe4b5 }))
  );
  havenOrb.position.set(2.4, 3.25, 56);
  const havenLight = new THREE.PointLight(0xffcf87, 3.4, 16, 1.6);
  havenLight.position.set(2.4, 3.2, 56);
  const havenRingMesh = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(havenRadius - 0.14, havenRadius, 36)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf5c451,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      })
    )
  );
  havenRingMesh.rotation.x = -Math.PI / 2;
  havenRingMesh.position.set(0, 0.04, 56);
  root.add(havenPost, havenOrb, havenLight, havenRingMesh);

  // 4. 11 BUILDINGS (6 houses [3 enterable], 1 infirmary, 1 storehouse, 1 forge, 1 relay, 1 watch post)
  const buildingSpecs: BuildingSpec[] = [
    // Enterable House 1 (SW)
    { id: 'house_1', name: 'Eastwatch Cottage', x: -18, z: 22, w: 8.5, d: 7.5, rotY: Math.PI / 2, enterable: true, kind: 'house' },
    // Enterable House 2 (NW)
    { id: 'house_2', name: 'Millwright House', x: -20, z: -18, w: 9.0, d: 8.0, rotY: 0, enterable: true, kind: 'house' },
    // Enterable House 3 (NE)
    { id: 'house_3', name: 'Weaver House', x: 20, z: -20, w: 8.5, d: 7.5, rotY: 0, enterable: true, kind: 'house' },
    // Closed Houses 4, 5, 6
    { id: 'house_4', name: 'Boarded Cottage', x: 22, z: 26, w: 8.0, d: 7.0, rotY: -Math.PI / 2, enterable: false, kind: 'house' },
    { id: 'house_5', name: 'Closed Dwelling', x: -42, z: 32, w: 8.5, d: 7.5, rotY: Math.PI / 2, enterable: false, kind: 'house' },
    { id: 'house_6', name: 'Shuttered Home', x: 44, z: -6, w: 8.0, d: 7.0, rotY: -Math.PI / 2, enterable: false, kind: 'house' },
    // Enterable Infirmary (SE near plaza)
    { id: 'infirmary', name: 'Infirmary', x: 21, z: 14, w: 10.0, d: 8.0, rotY: -Math.PI / 2, enterable: true, kind: 'infirmary' },
    // Enterable Storehouse (North-Central)
    { id: 'storehouse', name: 'Storehouse', x: -4, z: -36, w: 12.0, d: 9.0, rotY: 0, enterable: true, kind: 'storehouse' },
    // Enterable Forge (West)
    { id: 'forge', name: 'Cold Forge', x: -38, z: -4, w: 9.0, d: 8.0, rotY: Math.PI / 2, enterable: true, kind: 'forge' },
    // Enterable Relay Station (North-East)
    { id: 'relay_station', name: 'Relay Station', x: 36, z: -40, w: 8.5, d: 7.5, rotY: 0, enterable: true, kind: 'relay' },
  ];

  // Helper to transform local building coordinates to world
  const toWorld = (b: BuildingSpec, lx: number, ly: number, lz: number): THREE.Vector3 => {
    const v = new THREE.Vector3(lx, ly, lz);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), b.rotY);
    v.x += b.x;
    v.z += b.z;
    return v;
  };

  const addWorldBoxCollider = (
    cx: number,
    cz: number,
    wx: number,
    wz: number,
    rotY: number,
    minY: number,
    maxY: number,
    blocksMove: boolean,
    blocksSight: boolean,
    isIndoorWall = false
  ): BoxCollider => {
    const swap = Math.abs(Math.sin(rotY)) > 0.7;
    const hw = (swap ? wz : wx) * 0.5;
    const hd = (swap ? wx : wz) * 0.5;
    const col: BoxCollider = {
      minX: cx - hw,
      maxX: cx + hw,
      minZ: cz - hd,
      maxZ: cz + hd,
      minY,
      maxY,
      blocksMove,
      blocksSight,
      isIndoorWall,
    };
    colliders.push(col);
    return col;
  };

  const addDoorAt = (
    id: string,
    wx: number,
    wz: number,
    rotY: number,
    width: number,
    height: number,
    isGate = false
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0, wz);
    pivot.rotation.y = rotY;
    // Door hinge at -width/2 local X
    pivot.translateX(-width / 2);

    const doorMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width, height, 0.14)),
      isGate ? woodMat : woodMat
    );
    doorMesh.position.set(width / 2, height / 2, 0);
    doorMesh.castShadow = true;
    pivot.add(doorMesh);

    const handle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 0.14, 0.2)),
      darkMetalMat
    );
    handle.position.set(width - 0.16, 1.0, 0);
    pivot.add(handle);
    root.add(pivot);

    const swap = Math.abs(Math.sin(rotY)) > 0.7;
    const hw = swap ? 0.25 : width * 0.5;
    const hd = swap ? width * 0.5 : 0.25;
    const col: BoxCollider = {
      minX: wx - hw,
      maxX: wx + hw,
      minZ: wz - hd,
      maxZ: wz + hd,
      minY: 0,
      maxY: height,
      blocksMove: true,
      blocksSight: !isGate,
      doorId: id,
    };
    colliders.push(col);

    doors.push({
      id,
      pivot,
      collider: col,
      pos: new THREE.Vector3(wx, 0, wz),
      closedRotY: rotY,
      openRotY: rotY + Math.PI * 0.48,
      isOpen: false,
      isGate,
    });
  };

  let survivorASpawn = new THREE.Vector3(-18, 0, 22);
  let survivorBSpawn = new THREE.Vector3(-4, 0, -37);

  for (const b of buildingSpecs) {
    const wallH = 2.9; // Spec: ceilings 2.9m, doors 2.1m
    const wallT = 0.28;
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    g.rotation.y = b.rotY;
    root.add(g);

    // Pitched Roof
    const roofPeak = 1.6;
    const roofH = Math.hypot(b.w * 0.55, roofPeak);
    const roofAngle = Math.atan2(roofPeak, b.w * 0.5);
    const roofSideGeo = trackGeo(new THREE.BoxGeometry(b.w * 0.58, 0.18, b.d + 0.6));
    const roofL = new THREE.Mesh(roofSideGeo, roofMat);
    roofL.position.set(-b.w * 0.26, wallH + roofPeak * 0.45, 0);
    roofL.rotation.z = roofAngle;
    roofL.castShadow = true;
    const roofR = new THREE.Mesh(roofSideGeo, roofMat);
    roofR.position.set(b.w * 0.26, wallH + roofPeak * 0.45, 0);
    roofR.rotation.z = -roofAngle;
    roofR.castShadow = true;
    g.add(roofL, roofR);

    // Architectural building-kit trim (corner timber boards, plinth, eaves fascia, window shutters)
    const kitPieces = buildingKitPlan(b.w, b.d, wallH, 1.35, 2.1);
    for (const kp of kitPieces) {
      const mat =
        kp.role === 'glass'
          ? glassWindowMat
          : kp.role === 'stone'
          ? stoneMat
          : kp.role === 'trim'
          ? darkTrimMat
          : woodMat;
      const trimMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(kp.sx, kp.sy, kp.sz)), mat);
      trimMesh.position.set(kp.lx, kp.y, kp.lz);
      trimMesh.castShadow = kp.role !== 'glass';
      trimMesh.receiveShadow = true;
      g.add(trimMesh);
    }

    if (!b.enterable) {
      const solid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.w, wallH, b.d)), wallMat);
      solid.position.y = wallH / 2;
      solid.castShadow = true;
      solid.receiveShadow = true;
      g.add(solid);
      addWorldBoxCollider(b.x, b.z, b.w, b.d, b.rotY, 0, wallH, true, true);
      // Add subtle porch roof shadow alcove on one side
      const alcovePos = toWorld(b, 0, 0, b.d / 2 + 0.8);
      hidingSpots.push({
        id: `alcove_${b.id}`,
        type: 'shadow_alcove',
        label: 'Shadow Alcove',
        riskText: 'Darkness scaling — keep torch off & stay still',
        pos: alcovePos,
        peekPos: alcovePos.clone().add(new THREE.Vector3(0, 1.0, 0)),
        peekYaw: b.rotY,
        isIndoors: false,
        allowMultipleLanterns: true,
      });
      continue;
    }

    // Enterable interior floor + ceiling
    const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.w - 0.1, 0.08, b.d - 0.1)), woodMat);
    floor.position.y = 0.03;
    floor.receiveShadow = true;
    g.add(floor);

    const ceiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.w, 0.12, b.d)), woodMat);
    ceiling.position.y = wallH;
    g.add(ceiling);

    // Record indoor bounding zone (approximate world AABB)
    const swap = Math.abs(Math.sin(b.rotY)) > 0.7;
    const hw = (swap ? b.d : b.w) * 0.5;
    const hd = (swap ? b.w : b.d) * 0.5;
    indoorZones.push({
      minX: b.x - hw,
      maxX: b.x + hw,
      minZ: b.z - hd,
      maxZ: b.z + hd,
      name: b.name,
    });

    // Back wall (-Z)
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.w, wallH, wallT)), wallMat);
    backWall.position.set(0, wallH / 2, -b.d / 2 + wallT / 2);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    g.add(backWall);
    const bwWorld = toWorld(b, 0, 0, -b.d / 2 + wallT / 2);
    addWorldBoxCollider(bwWorld.x, bwWorld.z, b.w, wallT, b.rotY, 0, wallH, true, true, true);

    // Left & Right walls
    const sideGeo = trackGeo(new THREE.BoxGeometry(wallT, wallH, b.d));
    const leftWall = new THREE.Mesh(sideGeo, wallMat);
    leftWall.position.set(-b.w / 2 + wallT / 2, wallH / 2, 0);
    leftWall.castShadow = true;
    const rightWall = leftWall.clone();
    rightWall.position.set(b.w / 2 - wallT / 2, wallH / 2, 0);
    g.add(leftWall, rightWall);

    const lwWorld = toWorld(b, -b.w / 2 + wallT / 2, 0, 0);
    addWorldBoxCollider(lwWorld.x, lwWorld.z, wallT, b.d, b.rotY, 0, wallH, true, true, true);
    const rwWorld = toWorld(b, b.w / 2 - wallT / 2, 0, 0);
    addWorldBoxCollider(rwWorld.x, rwWorld.z, wallT, b.d, b.rotY, 0, wallH, true, true, true);

    // Front wall (+Z) with 1.3m wide x 2.1m high doorway
    const doorW = 1.35;
    const doorH = 2.1;
    const segW = (b.w - doorW) / 2;
    const frontL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(segW, wallH, wallT)), wallMat);
    frontL.position.set(-b.w / 2 + segW / 2, wallH / 2, b.d / 2 - wallT / 2);
    const frontR = frontL.clone();
    frontR.position.set(b.w / 2 - segW / 2, wallH / 2, b.d / 2 - wallT / 2);
    const lintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorW, wallH - doorH, wallT)),
      wallMat
    );
    lintel.position.set(0, doorH + (wallH - doorH) / 2, b.d / 2 - wallT / 2);
    g.add(frontL, frontR, lintel);

    const flWorld = toWorld(b, -b.w / 2 + segW / 2, 0, b.d / 2 - wallT / 2);
    addWorldBoxCollider(flWorld.x, flWorld.z, segW, wallT, b.rotY, 0, wallH, true, true, true);
    const frWorld = toWorld(b, b.w / 2 - segW / 2, 0, b.d / 2 - wallT / 2);
    addWorldBoxCollider(frWorld.x, frWorld.z, segW, wallT, b.rotY, 0, wallH, true, true, true);

    const doorWorld = toWorld(b, 0, 0, b.d / 2 - wallT / 2);
    addDoorAt(`door_${b.id}`, doorWorld.x, doorWorld.z, b.rotY, doorW - 0.05, doorH, false);

    // Interior furnishings & hiding spots
    if (b.kind === 'house' || b.kind === 'infirmary') {
      // Wardrobe (Type 1)
      const ward = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.05, 0.72)), woodMat);
      ward.position.set(-b.w / 2 + 0.9, 1.025, -b.d / 2 + 0.7);
      g.add(ward);
      const wardWorld = toWorld(b, -b.w / 2 + 0.9, 0, -b.d / 2 + 0.7);
      const wardPeek = toWorld(b, -b.w / 2 + 0.9, 1.3, -b.d / 2 + 1.15);
      hidingSpots.push({
        id: `wardrobe_${b.id}`,
        type: 'wardrobe',
        label: 'Wardrobe',
        riskText: 'Max 1 lantern · Hold breath if Kael nears',
        pos: wardWorld,
        peekPos: wardPeek,
        peekYaw: b.rotY,
        isIndoors: true,
        allowMultipleLanterns: false,
        mesh: ward,
      });

      // Bed (Type 2: Under Bed)
      const bedFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.55, 2.1)), woodMat);
      bedFrame.position.set(b.w / 2 - 1.1, 0.42, -b.d / 2 + 1.4);
      const mattress = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.15, 0.2, 1.95)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4254, roughness: 0.9 }))
      );
      mattress.position.set(b.w / 2 - 1.1, 0.72, -b.d / 2 + 1.4);
      g.add(bedFrame, mattress);

      const bedWorld = toWorld(b, b.w / 2 - 1.1, 0, -b.d / 2 + 1.4);
      hidingSpots.push({
        id: `underbed_${b.id}`,
        type: 'under_bed',
        label: 'Under Bed',
        riskText: 'Fast crouch hide · Glow leaks from sides',
        pos: bedWorld,
        peekPos: toWorld(b, b.w / 2 - 1.1, 0.45, -b.d / 2 + 2.4),
        peekYaw: b.rotY,
        isIndoors: true,
        allowMultipleLanterns: true,
      });

      // Table + Rug + Curtained Window shadow alcove
      const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.78, 0.95)), woodMat);
      table.position.set(0.2, 0.39, 0.2);
      g.add(table);

      const rug = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.6, 1.8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x1b3b34, roughness: 0.95 }))
      );
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(0, 0.08, 0.4);
      g.add(rug);

      const curtainWorld = toWorld(b, -b.w / 2 + 0.7, 0, 1.2);
      hidingSpots.push({
        id: `curtain_${b.id}`,
        type: 'shadow_alcove',
        label: 'Behind Curtains',
        riskText: 'Darkness alcove · Turn torch off',
        pos: curtainWorld,
        peekPos: curtainWorld.clone().add(new THREE.Vector3(0, 1.0, 0)),
        peekYaw: b.rotY + Math.PI / 2,
        isIndoors: true,
        allowMultipleLanterns: true,
      });

      if (b.id === 'house_1') {
        survivorASpawn = toWorld(b, 1.6, 0, -0.5);
      }
      if (b.id === 'house_2') {
        // Cellar hatch in House 2
        const hatch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.1, 1.3)), darkMetalMat);
        hatch.position.set(-1.5, 0.09, 1.2);
        g.add(hatch);
        const hPos = toWorld(b, -1.5, 0, 1.2);
        hidingSpots.push({
          id: `cellar_${b.id}`,
          type: 'cellar',
          label: 'Cellar Hatch',
          riskText: 'Fully hidden · Single exit if seen entering',
          pos: hPos,
          peekPos: hPos.clone().add(new THREE.Vector3(0, 0.95, 0)),
          peekYaw: b.rotY,
          isIndoors: true,
          allowMultipleLanterns: true,
          mesh: hatch,
        });
      }
    } else if (b.kind === 'storehouse') {
      // Shelves, crates, cellar hatch, and Survivor B pinned under fallen beam
      const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.1, 0.8)), woodMat);
      shelf.position.set(-3.4, 1.05, -3.2);
      g.add(shelf);

      const hatch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.1, 1.4)), darkMetalMat);
      hatch.position.set(3.2, 0.09, -2.0);
      g.add(hatch);
      const hPos = toWorld(b, 3.2, 0, -2.0);
      hidingSpots.push({
        id: 'cellar_storehouse',
        type: 'cellar',
        label: 'Storehouse Cellar',
        riskText: 'Fully hidden · Single exit if seen entering',
        pos: hPos,
        peekPos: hPos.clone().add(new THREE.Vector3(0, 0.95, 0)),
        peekYaw: b.rotY,
        isIndoors: true,
        allowMultipleLanterns: true,
        mesh: hatch,
      });

      // Fallen beam visual over Survivor B
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.28, 0.32)), woodMat);
      beam.position.set(-1.0, 0.42, -1.0);
      beam.rotation.z = 0.18;
      g.add(beam);
      survivorBSpawn = toWorld(b, -1.0, 0, -1.0);
    } else if (b.kind === 'forge') {
      const anvil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.85, 0.55)), darkMetalMat);
      anvil.position.set(0, 0.425, -1.2);
      const hearth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.4, 1.4)), stoneMat);
      hearth.position.set(-2.5, 1.2, -2.5);
      g.add(anvil, hearth);

      const tableHide = toWorld(b, 2.2, 0, -1.5);
      const tableM = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.85, 0.95)), woodMat);
      tableM.position.set(2.2, 0.425, -1.5);
      g.add(tableM);
      hidingSpots.push({
        id: 'undertable_forge',
        type: 'under_bed',
        label: 'Under Forge Bench',
        riskText: 'Fast crouch hide · Glow leaks from sides',
        pos: tableHide,
        peekPos: tableHide.clone().add(new THREE.Vector3(0, 0.5, 1.0)),
        peekYaw: b.rotY,
        isIndoors: true,
        allowMultipleLanterns: true,
      });
    } else if (b.kind === 'relay') {
      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.85, 0.9)), darkMetalMat);
      desk.position.set(0, 0.425, -1.8);
      g.add(desk);
      const hideP = toWorld(b, 2.2, 0, -1.6);
      hidingSpots.push({
        id: 'alcove_relay',
        type: 'shadow_alcove',
        label: 'Relay Cabinet Shadow',
        riskText: 'Darkness alcove · Turn torch off',
        pos: hideP,
        peekPos: hideP.clone().add(new THREE.Vector3(0, 1.0, 0)),
        peekYaw: b.rotY,
        isIndoors: true,
        allowMultipleLanterns: true,
      });
    }
  }

  // 11th building: WATCH POST with climbable ladder + elevated platform (Type 8: Roof/Watch Platform)
  const wpPos = new THREE.Vector3(26, 0, -6);
  const wpGroup = new THREE.Group();
  wpGroup.position.copy(wpPos);
  const postGeo = trackGeo(new THREE.BoxGeometry(0.22, 3.4, 0.22));
  [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(postGeo, woodMat);
    p.position.set(px, 1.7, pz);
    p.castShadow = true;
    wpGroup.add(p);
  });
  const wpDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.2, 3.4)), woodMat);
  wpDeck.position.y = 3.2;
  wpDeck.receiveShadow = true;
  wpGroup.add(wpDeck);
  // Railings
  const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.8, 0.14)), woodMat);
  rail.position.set(0, 3.7, -1.65);
  wpGroup.add(rail);
  // Ladder on +Z face
  for (let r = 0; r < 7; r++) {
    const rung = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.08, 0.08)), woodMat);
    rung.position.set(0, 0.45 + r * 0.45, 1.75);
    wpGroup.add(rung);
  }
  root.add(wpGroup);
  colliders.push({
    minX: wpPos.x - 1.6,
    maxX: wpPos.x + 1.6,
    minZ: wpPos.z - 1.6,
    maxZ: wpPos.z + 1.6,
    minY: 0,
    maxY: 2.9,
    blocksMove: true,
    blocksSight: false,
  });

  const watchLadderBottom = new THREE.Vector3(wpPos.x, 0, wpPos.z + 2.3);
  const watchLadderTop = new THREE.Vector3(wpPos.x, 3.3, wpPos.z);
  hidingSpots.push({
    id: 'watch_platform',
    type: 'watch_roof',
    label: 'Watch Post Platform',
    riskText: 'High ground · Crouch to hide silhouette',
    pos: watchLadderTop.clone(),
    peekPos: watchLadderTop.clone().add(new THREE.Vector3(0, 0.85, 0)),
    peekYaw: Math.PI,
    isIndoors: false,
    allowMultipleLanterns: true,
  });

  // 5. WINDMILL SILHOUETTE + LEVER (Distraction tool)
  const millPos = new THREE.Vector3(-34, 0, -28);
  const millGroup = new THREE.Group();
  millGroup.position.copy(millPos);
  const millTower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 2.2, 8.5, 8)), wallMat);
  millTower.position.y = 4.25;
  millTower.castShadow = true;
  const millRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.9, 2.1, 8)), roofMat);
  millRoof.position.y = 9.5;
  const windmillBlades = new THREE.Group();
  windmillBlades.position.set(0, 7.6, 1.55);
  const bladeGeo = trackGeo(new THREE.BoxGeometry(0.45, 7.4, 0.08));
  const b1 = new THREE.Mesh(bladeGeo, woodMat);
  const b2 = new THREE.Mesh(bladeGeo, woodMat);
  b2.rotation.z = Math.PI / 2;
  windmillBlades.add(b1, b2);
  millGroup.add(millTower, millRoof, windmillBlades);
  root.add(millGroup);
  colliders.push({
    minX: millPos.x - 2.2,
    maxX: millPos.x + 2.2,
    minZ: millPos.z - 2.2,
    maxZ: millPos.z + 2.2,
    minY: 0,
    maxY: 8.5,
    blocksMove: true,
    blocksSight: true,
  });
  const windmillLeverPos = new THREE.Vector3(millPos.x, 0, millPos.z + 2.8);
  const leverPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 1.2, 0.4)), darkMetalMat);
  leverPost.position.set(windmillLeverPos.x, 0.6, windmillLeverPos.z);
  root.add(leverPost);

  // 6. POND + REEDS (East side) & DITCH + ROPE BRIDGE (West edge)
  const pondZone = { x: 38, z: -22, radius: 6.5 };
  const pondMesh = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(pondZone.radius, 24)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b2232,
        roughness: 0.15,
        metalness: 0.55,
      })
    )
  );
  pondMesh.rotation.x = -Math.PI / 2;
  pondMesh.position.set(pondZone.x, 0.03, pondZone.z);
  root.add(pondMesh);

  // Ditch + Rope bridge on west edge
  const ditchMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.4, 0.3, 28)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.95 }))
  );
  ditchMesh.position.set(-50, 0.01, 14);
  root.add(ditchMesh);

  const ropeBridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.18, 2.2)), woodMat);
  ropeBridge.position.set(-50, 0.14, 14);
  root.add(ropeBridge);

  // 7. MARKET STALLS (4) + LOOT SPOTS + HAY CART + KNOCKABLE CRATES
  const stallCoords = [
    new THREE.Vector3(-8, 0, 8),
    new THREE.Vector3(8, 0, 8),
    new THREE.Vector3(-9, 0, -9),
    new THREE.Vector3(10, 0, -9),
  ];
  stallCoords.forEach((sc, idx) => {
    const sg = new THREE.Group();
    sg.position.copy(sc);
    const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.95, 1.1)), woodMat);
    counter.position.y = 0.475;
    counter.castShadow = true;
    const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 0.12, 1.6)), bannerMat);
    canopy.position.y = 2.25;
    sg.add(counter, canopy);
    root.add(sg);
    colliders.push({
      minX: sc.x - 1.3,
      maxX: sc.x + 1.3,
      minZ: sc.z - 0.55,
      maxZ: sc.z + 0.55,
      minY: 0,
      maxY: 1.1,
      blocksMove: true,
      blocksSight: false,
    });

    // Cover hiding spot behind market stall
    hidingSpots.push({
      id: `stall_cover_${idx}`,
      type: 'cover_stall',
      label: 'Market Stall Cover',
      riskText: 'Directional cover — crouch opposite Kael',
      pos: sc.clone().add(new THREE.Vector3(0, 0, -1.0)),
      peekPos: sc.clone().add(new THREE.Vector3(0, 1.0, -0.7)),
      peekYaw: 0,
      isIndoors: false,
      allowMultipleLanterns: true,
      mesh: sg,
    });

    // Searchable goods on stalls
    const lootGroup = new THREE.Group();
    lootGroup.position.copy(sc).add(new THREE.Vector3(0.5, 1.0, 0));
    const pouch = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 0.2, 0.28)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: idx % 2 === 0 ? 0x22d3ee : 0xf5c451,
          roughness: 0.5,
        })
      )
    );
    lootGroup.add(pouch);
    root.add(lootGroup);
    marketLoots.push({
      id: `loot_${idx}`,
      pos: sc.clone().add(new THREE.Vector3(0, 0, 1.0)),
      searched: false,
      reward: idx % 2 === 0 ? 'signalTonic' : 'quietCloth',
      mesh: lootGroup,
    });
  });

  // Hay Cart (Type 6: fully hidden hay cart)
  const hayCartPos = new THREE.Vector3(14, 0, 28);
  const hayCart = new THREE.Group();
  hayCart.position.copy(hayCartPos);
  const cartBed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.9, 1.5)), woodMat);
  cartBed.position.y = 0.65;
  const hayMound = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.1, 0.8, 1.3)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x4b4222, roughness: 0.95 }))
  );
  hayMound.position.y = 1.15;
  hayCart.add(cartBed, hayMound);
  root.add(hayCart);
  hidingSpots.push({
    id: 'hay_cart_south',
    type: 'cover_stall',
    label: 'Hay Cart',
    riskText: 'Fully hidden · Rustle noise on enter',
    pos: hayCartPos.clone(),
    peekPos: hayCartPos.clone().add(new THREE.Vector3(0, 1.25, 0)),
    peekYaw: 0,
    isIndoors: false,
    allowMultipleLanterns: true,
    mesh: hayCart,
  });

  // Knockable crate/barrel props (6 scattered along lanes)
  const propCoords = [
    new THREE.Vector3(-6, 0, 26),
    new THREE.Vector3(7, 0, 20),
    new THREE.Vector3(-14, 0, -4),
    new THREE.Vector3(15, 0, -14),
    new THREE.Vector3(-24, 0, -28),
    new THREE.Vector3(24, 0, -28),
  ];
  propCoords.forEach((pc, idx) => {
    const pg = new THREE.Group();
    pg.position.copy(pc);
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.38, 0.95, 10)), woodMat);
    barrel.position.y = 0.475;
    barrel.castShadow = true;
    pg.add(barrel);
    root.add(pg);
    knockProps.push({ id: `prop_${idx}`, pos: pc.clone(), knocked: false, mesh: pg });
  });

  // 2 Burnable Wooden Barriers (Fire shortcut)
  const barrierSpecs = [
    { id: 'barrier_west', pos: new THREE.Vector3(-28, 0, 10), rotY: 0 },
    { id: 'barrier_north', pos: new THREE.Vector3(14, 0, -34), rotY: Math.PI / 2 },
  ];
  for (const bs of barrierSpecs) {
    const bg = new THREE.Group();
    bg.position.copy(bs.pos);
    bg.rotation.y = bs.rotY;
    const planks = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.8, 0.35)), woodMat);
    planks.position.y = 0.9;
    planks.castShadow = true;
    bg.add(planks);
    root.add(bg);
    const col = addWorldBoxCollider(bs.pos.x, bs.pos.z, 3.4, 0.4, bs.rotY, 0, 1.8, true, false);
    burnBarriers.push({ id: bs.id, pos: bs.pos.clone(), burned: false, mesh: bg, collider: col });
  }

  // 8. TALL GRASS & REEDS (InstancedMesh + Hiding Spots)
  const grassSpots = [
    new THREE.Vector3(31, 0, -18),
    new THREE.Vector3(44, 0, -24),
    new THREE.Vector3(-12, 0, 38),
    new THREE.Vector3(16, 0, 38),
    new THREE.Vector3(-34, 0, -14),
    new THREE.Vector3(4, 0, -22),
  ];
  grassSpots.forEach((gp, idx) => {
    grassPatches.push({ pos: gp.clone(), radius: 3.6 });
    hidingSpots.push({
      id: `grass_${idx}`,
      type: 'tall_grass',
      label: idx < 2 ? 'Pond Reeds' : 'Tall Grass',
      riskText: 'Crouch to hide · Moving rustles (wind masks it)',
      pos: gp.clone(),
      peekPos: gp.clone().add(new THREE.Vector3(0, 0.95, 0)),
      peekYaw: 0,
      isIndoors: false,
      allowMultipleLanterns: true,
    });
  });

  // Instanced grass blades across all grass patches
  const bladesPerPatch = Math.round(45 * grassDensityMult);
  const totalBlades = grassSpots.length * bladesPerPatch;
  let grassInstanced: THREE.InstancedMesh | null = null;
  if (totalBlades > 0) {
    const bladeGeo = trackGeo(new THREE.ConeGeometry(0.08, 1.15, 3));
    bladeGeo.translate(0, 0.575, 0);
    const bladeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1d3b2f, roughness: 0.9 })
    );
    grassInstanced = new THREE.InstancedMesh(bladeGeo, bladeMat, totalBlades);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (const gp of grassSpots) {
      for (let i = 0; i < bladesPerPatch; i++) {
        const a = rng.range(0, Math.PI * 2);
        const r = rng.range(0, 3.4);
        dummy.position.set(gp.x + Math.cos(a) * r, 0, gp.z + Math.sin(a) * r);
        dummy.rotation.set(rng.range(-0.15, 0.15), rng.range(0, Math.PI), rng.range(-0.15, 0.15));
        dummy.scale.setScalar(rng.range(0.8, 1.25));
        dummy.updateMatrix();
        grassInstanced.setMatrixAt(idx++, dummy.matrix);
      }
    }
    grassInstanced.instanceMatrix.needsUpdate = true;
    grassInstanced.computeBoundingSphere();
    root.add(grassInstanced);
  }

  // 9. FENCES + GATES + OUTER TREELINE (Perimeter of 140x140 playable zone)
  const fenceHalf = 66;
  const fencePostGeo = trackGeo(new THREE.BoxGeometry(0.24, 1.45, 0.24));
  const fenceRailGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.12, 0.1));
  const addFenceLine = (x1: number, z1: number, x2: number, z2: number, hasGateGap = false) => {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(1, Math.floor(dist / 3.8));
    const dx = (x2 - x1) / steps;
    const dz = (z2 - z1) / steps;
    const rotY = Math.atan2(dx, dz) + Math.PI / 2;
    for (let i = 0; i < steps; i++) {
      if (hasGateGap && Math.abs(i - Math.floor(steps / 2)) <= 1) continue;
      const px = x1 + dx * (i + 0.5);
      const pz = z1 + dz * (i + 0.5);
      const rail = new THREE.Mesh(fenceRailGeo, woodMat);
      rail.position.set(px, 0.85, pz);
      rail.rotation.y = rotY;
      const post = new THREE.Mesh(fencePostGeo, woodMat);
      post.position.set(px - dx * 0.5, 0.72, pz - dz * 0.5);
      root.add(rail, post);
    }
    if (!hasGateGap) {
      addWorldBoxCollider((x1 + x2) / 2, (z1 + z2) / 2, dist, 0.5, rotY, 0, 2.0, true, false);
    }
  };
  addFenceLine(-fenceHalf, -fenceHalf, fenceHalf, -fenceHalf, false);
  addFenceLine(-fenceHalf, -fenceHalf, -fenceHalf, fenceHalf, false);
  addFenceLine(fenceHalf, -fenceHalf, fenceHalf, fenceHalf, false);
  addFenceLine(-fenceHalf, fenceHalf, -5.2, fenceHalf, false);
  addFenceLine(5.2, fenceHalf, fenceHalf, fenceHalf, false);

  // Inner courtyard fence with operable gate
  addDoorAt('fence_gate_west', -16, 4, 0, 1.8, 1.4, true);

  // Outer Dark Treeline (InstancedMesh around 68m..92m)
  const treeCount = 72;
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 8.5, 6));
  trunkGeo.translate(0, 4.25, 0);
  const treeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0b0f18, roughness: 0.95 }));
  const trees = new THREE.InstancedMesh(trunkGeo, treeMat, treeCount);
  const tDummy = new THREE.Object3D();
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2 + rng.range(-0.04, 0.04);
    const r = rng.range(70, 92);
    tDummy.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    tDummy.scale.set(rng.range(0.85, 1.3), rng.range(0.8, 1.45), rng.range(0.85, 1.3));
    tDummy.updateMatrix();
    trees.setMatrixAt(i, tDummy.matrix);
  }
  trees.instanceMatrix.needsUpdate = true;
  trees.computeBoundingSphere();
  root.add(trees);

  // 10. STREET LAMPS (2 flickering + relay cluster lamps)
  const addLamp = (x: number, z: number, flicker: boolean): THREE.PointLight => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 6)), darkMetalMat);
    pole.position.set(x, 1.8, z);
    const bulb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.14, 8, 8)),
      trackMat(new THREE.MeshBasicMaterial({ color: flicker ? 0xf5d08a : 0x34d399 }))
    );
    bulb.position.set(x, 3.65, z);
    const light = new THREE.PointLight(flicker ? 0xf5d08a : 0x34d399, flicker ? 1.1 : 0, 12, 2);
    light.position.set(x, 3.55, z);
    root.add(pole, bulb, light);
    if (flicker) flickerLamps.push(light);
    return light;
  };
  addLamp(-4.5, 14, true);
  addLamp(5.0, -14, true);
  const clusterLampNW = addLamp(-14, -22, false);
  const clusterLampNE = addLamp(18, -28, false);

  // 11. RELAYS x2
  const relaySpecs = [
    { id: 'relay_1', pos: new THREE.Vector3(36, 0, -44), linked: [clusterLampNE] },
    { id: 'relay_2', pos: new THREE.Vector3(-40, 0, -20), linked: [clusterLampNW] },
  ];
  for (const rs of relaySpecs) {
    const rg = new THREE.Group();
    rg.position.copy(rs.pos);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.6, 2.2, 6)), darkMetalMat);
    base.position.y = 1.1;
    const coreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x164e3f,
        emissive: 0x34d399,
        emissiveIntensity: 0.35,
        roughness: 0.3,
      })
    );
    const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.35, 0)), coreMat);
    core.position.y = 2.55;
    const light = new THREE.PointLight(0x34d399, 0.5, 12, 2);
    light.position.y = 2.55;
    rg.add(base, core, light);
    root.add(rg);
    relays.push({
      id: rs.id,
      pos: rs.pos.clone(),
      restored: false,
      group: rg,
      coreMat,
      light,
      linkedLampLights: rs.linked,
    });
  }

  // 12. MIST PATCHES IN HOLLOWS (reduce sight range)
  const mistCoords = [
    new THREE.Vector3(-26, 0.15, 6),
    new THREE.Vector3(28, 0.15, -22),
    new THREE.Vector3(-6, 0.15, -24),
  ];
  const mistMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x263248,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  for (const mc of mistCoords) {
    const m = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.5, 8.5, 1.8, 14)), mistMat);
    m.position.copy(mc);
    root.add(m);
    mistPatches.push({ pos: mc.clone(), radius: 8.0, mesh: m });
  }

  // 13. SOUL LANTERNS x3 (Deterministic seeded placement >= 25m apart, never inside haven)
  const candidatePlinths = [
    new THREE.Vector3(0, 0, -1.6), // Plaza well plinth
    new THREE.Vector3(-38, 0, -5.5), // Inside Cold Forge
    new THREE.Vector3(21, 0, 13.5), // Inside Infirmary
    new THREE.Vector3(20, 0, -20.5), // Inside Weaver House
    new THREE.Vector3(-20, 0, -18.5), // Inside Millwright House
    new THREE.Vector3(-4, 0, -35.5), // Storehouse
    new THREE.Vector3(38, 0, -14), // Pond edge shrine
    new THREE.Vector3(-46, 0, 14), // Rope bridge edge
  ];
  rng.shuffle(candidatePlinths);
  const chosenLanternPositions: THREE.Vector3[] = [];
  for (const cand of candidatePlinths) {
    if (chosenLanternPositions.length >= 3) break;
    if (cand.distanceTo(havenPos) < 22) continue;
    const tooClose = chosenLanternPositions.some((p) => p.distanceTo(cand) < 25);
    if (!tooClose) chosenLanternPositions.push(cand);
  }
  // Fallback safety if shuffle constrained
  while (chosenLanternPositions.length < 3) {
    chosenLanternPositions.push(candidatePlinths[chosenLanternPositions.length]);
  }

  chosenLanternPositions.forEach((lp, idx) => {
    const lg = new THREE.Group();
    lg.position.copy(lp);

    const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.34, 0.72, 6)), stoneMat);
    plinth.position.y = 0.36;
    root.add(plinth);
    plinth.position.set(lp.x, 0.36, lp.z);

    // 0.45m black-glass Soul Lantern cage
    const cage = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 6)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0b0e16, roughness: 0.25, metalness: 0.75 }))
    );
    cage.position.y = 0.96;
    const soulOrb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.11, 10, 10)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfff3d6,
          emissive: 0xffe4b5,
          emissiveIntensity: 2.5,
        })
      )
    );
    soulOrb.position.y = 0.96;
    const light = new THREE.PointLight(0xffe4b5, 1.8, 12, 2);
    light.position.y = 1.05;
    lg.add(cage, soulOrb, light);
    root.add(lg);

    lanterns.push({
      id: `lantern_${idx}`,
      homePos: lp.clone(),
      pos: lp.clone(),
      state: 'plinth',
      group: lg,
      light,
    });
  });

  // 14. Dust motes floating in night air
  const dustCount = 120;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = rng.range(-55, 55);
    dustPos[i * 3 + 1] = rng.range(0.5, 4.5);
    dustPos[i * 3 + 2] = rng.range(-55, 55);
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    trackMat(
      new THREE.PointsMaterial({
        color: 0x94a3b8,
        size: 0.08,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      })
    )
  );
  root.add(dustPoints);

  // Kael spawn & patrol waypoints (far north side)
  const kaelSpawn = new THREE.Vector3(-12, 0, -54);
  const patrolPoints = [
    new THREE.Vector3(-24, 0, -48),
    new THREE.Vector3(24, 0, -48),
    new THREE.Vector3(34, 0, -10),
    new THREE.Vector3(0, 0, -14),
    new THREE.Vector3(-34, 0, -18),
    new THREE.Vector3(-28, 0, 14),
    new THREE.Vector3(24, 0, 22),
  ];

  return {
    root,
    colliders,
    doors,
    hidingSpots,
    lanterns,
    relays,
    marketLoots,
    knockProps,
    burnBarriers,
    mistPatches,
    grassPatches,
    indoorZones,
    pondZone,
    havenPos,
    havenRadius,
    havenLight,
    havenRingMesh,
    windmillBlades,
    windmillLeverPos,
    windmillUsed: false,
    windmillActiveTimer: 0,
    watchLadderBottom,
    watchLadderTop,
    survivorASpawn,
    survivorBSpawn,
    kaelSpawn,
    patrolPoints,
    flickerLamps,
    windBanners,
    grassInstanced,
    dustPoints,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
