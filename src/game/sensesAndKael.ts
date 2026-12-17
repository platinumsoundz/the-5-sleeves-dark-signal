import * as THREE from 'three';
import {
  DifficultyConfig,
  KAEL_VOICE_LINES,
  KaelSense,
  KaelState,
  KaelVoiceLine,
} from '../types/game';
import { BoxCollider, DoorEntity, SettlementWorld } from '../world/settlementBuilder';

/**
 * Senses & Kael AI System:
 * - Line-of-sight checks against walls & closed doors
 * - Sound / Light / Signal independent attraction & HUD alert icons
 * - Fair state escalation: DORMANT -> SEARCHING -> STALKING -> HUNTING
 * - De-escalation: 1 state per 8s unseen/quiet/dark
 * - Seen-enter hiding spot search (3-6s)
 * - Anti-camping rules (haven >20m unless hunting, hiding spot <=12s)
 */

export interface SenseEmission {
  soundRadius: number;
  lightRadius: number;
  signalPingRadius: number;
  signalLevel: number; // 0..100 for HUD meter
}

export interface KaelControllerState {
  pos: THREE.Vector3;
  yaw: number;
  state: KaelState;
  alertSense: KaelSense;
  eyeFill: number; // 0..1
  investigateTarget: THREE.Vector3 | null;
  investigateTimer: number;
  deescalateTimer: number;
  patrolIndex: number;
  seenEnterSpotId: string | null;
  seenEnterSearchTimer: number;
  campSpotTimer: number;
  voiceCooldown: number;
  lastVoiceLine: KaelVoiceLine | null;
  closestApproach: number;
  timesSpotted: number;
  wasSpottedInCurrentEncounter: boolean;
}

export function segmentIntersectsAABB2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  c: BoxCollider
): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dz = bz - az;

  const p = [-dx, dx, -dz, dz];
  const q = [ax - c.minX, c.maxX - ax, az - c.minZ, c.maxZ - az];

  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-6) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

export function hasLineOfSight(
  from: THREE.Vector3,
  to: THREE.Vector3,
  world: SettlementWorld
): { clear: boolean; wallCount: number; closedDoorCount: number } {
  let wallCount = 0;
  let closedDoorCount = 0;

  for (const c of world.colliders) {
    if (!c.blocksSight) continue;
    if (c.doorId) {
      const door = world.doors.find((d) => d.id === c.doorId);
      if (door && door.isOpen) continue;
      if (segmentIntersectsAABB2D(from.x, from.z, to.x, to.z, c)) {
        closedDoorCount += 1;
      }
    } else if (segmentIntersectsAABB2D(from.x, from.z, to.x, to.z, c)) {
      wallCount += 1;
    }
  }

  return {
    clear: wallCount === 0 && closedDoorCount === 0,
    wallCount,
    closedDoorCount,
  };
}

export function createInitialKaelState(world: SettlementWorld): KaelControllerState {
  return {
    pos: world.kaelSpawn.clone(),
    yaw: 0,
    state: 'DORMANT',
    alertSense: 'none',
    eyeFill: 0,
    investigateTarget: null,
    investigateTimer: 0,
    deescalateTimer: 0,
    patrolIndex: 0,
    seenEnterSpotId: null,
    seenEnterSearchTimer: 0,
    campSpotTimer: 0,
    voiceCooldown: 7,
    lastVoiceLine: null,
    closestApproach: 999,
    timesSpotted: 0,
    wasSpottedInCurrentEncounter: false,
  };
}

export interface KaelStepInput {
  dt: number;
  playerPos: THREE.Vector3;
  playerHiddenSpotId: string | null;
  playerHiddenType: string | null;
  playerCrouching: boolean;
  playerMoving: boolean;
  playerTorchOn: boolean;
  playerCarriedLanterns: number;
  playerInHaven: boolean;
  playerInMist: boolean;
  playerInGrass: boolean;
  soundRadius: number;
  lightRadius: number;
  windAngleRad: number;
  windStrength: number;
  windActiveMasking: boolean; // Windmill masking settlement-wide 20s
  huntActive: boolean;
  possessionFull: boolean;
  difficulty: DifficultyConfig;
  reducedScare: boolean;
}

export interface KaelStepResult {
  triggerCapture: boolean;
  openedDoor: DoorEntity | null;
  voiceLineTriggered: KaelVoiceLine | null;
  searchedHidingSpotResult: 'none' | 'caught' | 'passed_breath';
}

const _dir = new THREE.Vector3();

export function stepKaelAI(
  kael: KaelControllerState,
  world: SettlementWorld,
  input: KaelStepInput,
  holdBreathSuccess: boolean
): KaelStepResult {
  const { dt, playerPos, difficulty } = input;
  let triggerCapture = false;
  let openedDoor: DoorEntity | null = null;
  let voiceLineTriggered: KaelVoiceLine | null = null;
  let searchedHidingSpotResult: 'none' | 'caught' | 'passed_breath' = 'none';

  const distToPlayer = kael.pos.distanceTo(playerPos);
  if (distToPlayer < kael.closestApproach) {
    kael.closestApproach = distToPlayer;
  }

  // Sense attenuation from walls, closed doors, mist, and downwind drift
  const los = hasLineOfSight(kael.pos, playerPos, world);
  let soundAtten = 1.0;
  if (los.wallCount > 0) soundAtten *= Math.pow(0.5, los.wallCount);
  if (los.closedDoorCount > 0) soundAtten *= Math.pow(0.3, los.closedDoorCount);
  if (input.windActiveMasking) soundAtten *= 0.25;

  // Wind drift bonus: if player is upwind of Kael, sound carries slightly farther toward Kael
  _dir.copy(kael.pos).sub(playerPos).setY(0);
  if (_dir.lengthSq() > 0.01) {
    _dir.normalize();
    const windDirX = Math.cos(input.windAngleRad);
    const windDirZ = Math.sin(input.windAngleRad);
    const downwindAlign = _dir.x * windDirX + _dir.z * windDirZ;
    soundAtten *= 1 + downwindAlign * 0.18 * input.windStrength;
  }

  const effectiveSoundRange = input.soundRadius * soundAtten * difficulty.senseMult;

  // Sight / Light detection
  let maxSightRange = 12 * difficulty.senseMult;
  if (input.playerTorchOn) maxSightRange = Math.max(maxSightRange, 30 * difficulty.senseMult);
  if (input.playerCarriedLanterns > 0) {
    maxSightRange = Math.max(maxSightRange, 18 * input.playerCarriedLanterns * difficulty.senseMult);
  }
  maxSightRange = Math.max(maxSightRange, input.lightRadius * difficulty.senseMult);
  if (input.playerInMist) maxSightRange *= 0.62;
  if (input.playerInGrass && input.playerCrouching && !input.playerTorchOn && input.playerCarriedLanterns === 0) {
    maxSightRange = Math.min(maxSightRange, 8.0);
  }
  if (input.playerHiddenSpotId && input.playerHiddenType !== 'watch_roof') {
    // Hidden players cannot be seen via standard LoS unless carrying a glowing lantern in a slatted wardrobe/bed
    if (
      (input.playerHiddenType === 'wardrobe' || input.playerHiddenType === 'under_bed') &&
      input.playerCarriedLanterns > 0
    ) {
      maxSightRange = 10 * difficulty.senseMult;
    } else {
      maxSightRange = 0;
    }
  }

  const canSeePlayer =
    !input.playerInHaven &&
    los.clear &&
    distToPlayer <= maxSightRange &&
    maxSightRange > 0;

  // Eye-fill build-up (0.8s close -> 2.0s far)
  if (canSeePlayer) {
    const fillDuration = THREE.MathUtils.lerp(0.8, 2.0, Math.min(1, distToPlayer / 25));
    kael.eyeFill = Math.min(1, kael.eyeFill + dt / fillDuration);
    if (kael.eyeFill >= 0.45) {
      kael.alertSense = 'light';
    }
    if (kael.eyeFill >= 1.0) {
      kael.investigateTarget = playerPos.clone();
      kael.investigateTimer = 5.0;
      kael.deescalateTimer = 0;
      if (!kael.wasSpottedInCurrentEncounter) {
        kael.timesSpotted += 1;
        kael.wasSpottedInCurrentEncounter = true;
      }
      if (kael.state === 'DORMANT' || kael.state === 'SEARCHING') {
        kael.state = 'STALKING';
      }
      if (distToPlayer < 25 || input.huntActive) {
        kael.state = 'HUNTING';
      }
    }
  } else {
    kael.eyeFill = Math.max(0, kael.eyeFill - dt * 0.65);
  }

  // Sound detection
  if (!input.playerInHaven && distToPlayer <= effectiveSoundRange && effectiveSoundRange > 1.5) {
    kael.investigateTarget = playerPos.clone();
    kael.investigateTimer = 4.5;
    kael.deescalateTimer = 0;
    if (kael.eyeFill < 0.5) kael.alertSense = 'sound';
    if (kael.state === 'DORMANT') {
      kael.state = 'SEARCHING';
    } else if (kael.state === 'SEARCHING' && distToPlayer < 12) {
      kael.state = 'STALKING';
    }
  }

  // Hunt phase pressure: Kael knows your general area & escalates faster
  if (input.huntActive && !input.playerInHaven) {
    if (kael.state === 'DORMANT') kael.state = 'SEARCHING';
    if (input.possessionFull) {
      kael.state = 'HUNTING';
      kael.investigateTarget = playerPos.clone();
    } else if (!kael.investigateTarget && Math.random() < dt * 0.25) {
      kael.investigateTarget = playerPos
        .clone()
        .add(new THREE.Vector3((Math.random() - 0.5) * 14, 0, (Math.random() - 0.5) * 14));
      kael.investigateTimer = 5;
    }
  }

  // Seen-enter hiding spot search (3-6s)
  if (kael.seenEnterSpotId) {
    kael.seenEnterSearchTimer -= dt;
    const spot = world.hidingSpots.find((s) => s.id === kael.seenEnterSpotId);
    if (spot) {
      kael.investigateTarget = spot.pos.clone();
      if (kael.seenEnterSearchTimer <= 0 && kael.pos.distanceTo(spot.pos) < 2.6) {
        if (input.playerHiddenSpotId === spot.id) {
          if (holdBreathSuccess && spot.type === 'wardrobe') {
            searchedHidingSpotResult = 'passed_breath';
          } else {
            searchedHidingSpotResult = 'caught';
            triggerCapture = true;
          }
        }
        kael.seenEnterSpotId = null;
      }
    } else {
      kael.seenEnterSpotId = null;
    }
  }

  // De-escalation: 1 state drop per 8s unseen + quiet + dark
  if (!canSeePlayer && distToPlayer > effectiveSoundRange && (!input.huntActive || input.playerInHaven)) {
    kael.deescalateTimer += dt;
    if (kael.deescalateTimer >= 8.0) {
      kael.deescalateTimer = 0;
      if (kael.state === 'HUNTING') kael.state = 'STALKING';
      else if (kael.state === 'STALKING') kael.state = 'SEARCHING';
      else if (kael.state === 'SEARCHING') {
        kael.state = 'DORMANT';
        kael.alertSense = 'none';
        kael.wasSpottedInCurrentEncounter = false;
      }
    }
  } else {
    kael.deescalateTimer = 0;
  }

  // Anti-camping hiding spot >12s
  if (input.playerHiddenSpotId && kael.pos.distanceTo(playerPos) < 5) {
    kael.campSpotTimer += dt;
    if (kael.campSpotTimer > 12) {
      kael.campSpotTimer = 0;
      kael.patrolIndex = (kael.patrolIndex + 1) % world.patrolPoints.length;
      kael.investigateTarget = world.patrolPoints[kael.patrolIndex].clone();
    }
  } else {
    kael.campSpotTimer = 0;
  }

  // Movement target selection
  let targetPos: THREE.Vector3;
  if (kael.state === 'HUNTING' && !input.playerInHaven && !input.playerHiddenSpotId) {
    targetPos = playerPos;
  } else if (kael.investigateTarget) {
    targetPos = kael.investigateTarget;
    if (kael.pos.distanceTo(targetPos) < 1.6) {
      kael.investigateTimer -= dt;
      if (kael.investigateTimer <= 0) {
        kael.investigateTarget = null;
      }
    }
  } else {
    targetPos = world.patrolPoints[kael.patrolIndex];
    if (kael.pos.distanceTo(targetPos) < 2.2) {
      kael.patrolIndex = (kael.patrolIndex + 1) % world.patrolPoints.length;
      targetPos = world.patrolPoints[kael.patrolIndex];
    }
  }

  // Anti-haven rule: cannot enter haven, forced >20m from haven unless HUNTING
  const distTargetHaven = targetPos.distanceTo(world.havenPos);
  if (kael.state !== 'HUNTING' && distTargetHaven < 20) {
    targetPos = world.patrolPoints[kael.patrolIndex];
  }

  // Move Kael toward target with wall sliding & door opening
  const speedBase =
    kael.state === 'DORMANT'
      ? 2.6
      : kael.state === 'SEARCHING'
      ? 3.4
      : kael.state === 'STALKING'
      ? 3.8
      : 5.9;
  const moveSpeed = speedBase * difficulty.kaelSpeedMult;

  _dir.copy(targetPos).sub(kael.pos).setY(0);
  const dLen = _dir.length();
  if (dLen > 0.35) {
    _dir.divideScalar(dLen);
    const desiredYaw = Math.atan2(_dir.x, _dir.z);
    let diff = desiredYaw - kael.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    kael.yaw += diff * Math.min(1, dt * 6);

    const stepX = _dir.x * moveSpeed * dt;
    const stepZ = _dir.z * moveSpeed * dt;

    // Open any closed door Kael walks up to
    for (const door of world.doors) {
      if (!door.isOpen && kael.pos.distanceTo(door.pos) < 1.9) {
        door.isOpen = true;
        openedDoor = door;
      }
    }

    const nextPos = kael.pos.clone();
    nextPos.x += stepX;
    if (!collidesWithWorld(nextPos.x, nextPos.z, 0.45, world)) {
      kael.pos.x = nextPos.x;
    } else {
      // Try sliding perpendicular
      kael.pos.z += Math.sign(_dir.z || 1) * moveSpeed * 0.55 * dt;
    }

    nextPos.copy(kael.pos);
    nextPos.z += stepZ;
    if (!collidesWithWorld(nextPos.x, nextPos.z, 0.45, world)) {
      kael.pos.z = nextPos.z;
    } else {
      kael.pos.x += Math.sign(_dir.x || 1) * moveSpeed * 0.55 * dt;
    }
  }

  // Keep Kael strictly outside haven circle
  const distKaelHaven = kael.pos.distanceTo(world.havenPos);
  if (distKaelHaven < world.havenRadius + 0.8) {
    _dir.copy(kael.pos).sub(world.havenPos).setY(0).normalize();
    kael.pos.copy(world.havenPos).addScaledVector(_dir, world.havenRadius + 0.85);
  }

  // Direct capture touch in HUNTING (fair: requires HUNTING state, never DORMANT instant capture)
  if (
    kael.state === 'HUNTING' &&
    !input.playerInHaven &&
    !input.playerHiddenSpotId &&
    kael.pos.distanceTo(playerPos) < 1.45
  ) {
    triggerCapture = true;
  }

  // Voice lines cooldown
  kael.voiceCooldown -= dt;
  if (kael.voiceCooldown <= 0 && distToPlayer < 48) {
    kael.voiceCooldown = kael.state === 'HUNTING' ? 6.5 : 10.5;
    const eligible = KAEL_VOICE_LINES.filter((l) => l.minState === kael.state || l.minState === 'DORMANT');
    if (eligible.length > 0) {
      const picked = eligible[Math.floor(Math.random() * eligible.length)];
      kael.lastVoiceLine = picked;
      voiceLineTriggered = picked;
    }
  }

  return {
    triggerCapture,
    openedDoor,
    voiceLineTriggered,
    searchedHidingSpotResult,
  };
}

export function collidesWithWorld(x: number, z: number, radius: number, world: SettlementWorld): boolean {
  if (x < -65 || x > 65 || z < -65 || z > 65) return true;
  for (const c of world.colliders) {
    if (!c.blocksMove) continue;
    if (c.doorId) {
      const d = world.doors.find((door) => door.id === c.doorId);
      if (d && d.isOpen) continue;
    }
    if (
      x + radius > c.minX &&
      x - radius < c.maxX &&
      z + radius > c.minZ &&
      z - radius < c.maxZ
    ) {
      return true;
    }
  }
  return false;
}

export function notifyKaelPing(
  kael: KaelControllerState,
  pingPos: THREE.Vector3,
  pingRadius: number,
  sense: KaelSense,
  difficulty: DifficultyConfig
): void {
  const dist = kael.pos.distanceTo(pingPos);
  if (dist <= pingRadius * difficulty.senseMult) {
    kael.investigateTarget = pingPos.clone();
    kael.investigateTimer = 5.5;
    kael.alertSense = sense;
    kael.deescalateTimer = 0;
    if (kael.state === 'DORMANT') kael.state = 'SEARCHING';
    else if (kael.state === 'SEARCHING' && dist < 18) kael.state = 'STALKING';
  }
}
