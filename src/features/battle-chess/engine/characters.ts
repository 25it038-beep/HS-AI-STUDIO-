import * as THREE from "three";
import type { Color, PieceSymbol } from "chess.js";
import type { FactionMaterials } from "./materials";

export interface WarriorRig {
  id: string;
  color: Color;
  type: PieceSymbol;
  root: THREE.Group;
  model: THREE.Group;
  body: THREE.Group;
  head?: THREE.Group;
  rightArm?: THREE.Group;
  leftArm?: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  cape?: THREE.Mesh;
  magicOrb?: THREE.Mesh;
  horseBody?: THREE.Group;
  horseLegs?: THREE.Group[];
  weaponTip: THREE.Object3D;
  plinth: THREE.Group;
  contactShadow: THREE.Mesh;
  idlePhase: number;
  baseFacingY: number;
}

function shadowFlag(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function buildPlinth(
  radius: number,
  mats: FactionMaterials
): THREE.Group {
  const g = new THREE.Group();

  // Octagonal carved stone/metal chess pedestal
  const baseGeo = new THREE.CylinderGeometry(radius * 0.94, radius, 0.08, 8);
  const base = new THREE.Mesh(baseGeo, mats.plinth);
  base.position.y = 0.04;
  g.add(base);

  const ringGeo = new THREE.CylinderGeometry(radius * 0.9, radius * 0.94, 0.025, 8);
  const ring = new THREE.Mesh(ringGeo, mats.plinthTrim);
  ring.position.y = 0.088;
  g.add(ring);

  const topGeo = new THREE.CylinderGeometry(radius * 0.82, radius * 0.88, 0.04, 8);
  const top = new THREE.Mesh(topGeo, mats.plinth);
  top.position.y = 0.115;
  g.add(top);

  return g;
}

function buildSword(
  bladeLen: number,
  bladeWidth: number,
  guardWidth: number,
  mats: FactionMaterials
): { group: THREE.Group; tip: THREE.Object3D } {
  const sword = new THREE.Group();

  // Pommel
  const pommel = new THREE.Mesh(
    new THREE.OctahedronGeometry(bladeWidth * 0.85, 0),
    mats.trim
  );
  pommel.position.y = -0.05;
  sword.add(pommel);

  // Grip
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.021, 0.16, 8),
    mats.leather
  );
  grip.position.y = 0.05;
  sword.add(grip);

  // Crossguard
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(guardWidth, 0.032, 0.042),
    mats.trim
  );
  guard.position.y = 0.14;
  sword.add(guard);

  // Fuller-sculpted blade via extruded diamond/hex profile
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(bladeWidth, 0);
  shape.lineTo(bladeWidth * 0.82, bladeLen * 0.84);
  shape.lineTo(0, bladeLen);
  shape.lineTo(-bladeWidth * 0.82, bladeLen * 0.84);
  shape.lineTo(-bladeWidth, 0);
  shape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  bladeGeo.translate(0, 0, -0.008);
  const blade = new THREE.Mesh(bladeGeo, mats.steelBlade);
  blade.position.y = 0.15;
  sword.add(blade);

  const tip = new THREE.Object3D();
  tip.position.set(0, 0.15 + bladeLen, 0);
  sword.add(tip);

  return { group: sword, tip };
}

function buildKiteShield(
  width: number,
  height: number,
  mats: FactionMaterials
): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, height * 0.48);
  s.quadraticCurveTo(width * 0.56, height * 0.45, width * 0.5, height * 0.1);
  s.quadraticCurveTo(width * 0.46, -height * 0.3, 0, -height * 0.52);
  s.quadraticCurveTo(-width * 0.46, -height * 0.3, -width * 0.5, height * 0.1);
  s.quadraticCurveTo(-width * 0.56, height * 0.45, 0, height * 0.48);

  const bodyGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.016);
  const shieldBody = new THREE.Mesh(bodyGeo, mats.cloth);
  g.add(shieldBody);

  // Outer metallic rim
  const rimGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.018,
    bevelEnabled: false,
  });
  rimGeo.scale(1.07, 1.05, 1.0);
  rimGeo.translate(0, 0, -0.022);
  const rim = new THREE.Mesh(rimGeo, mats.trim);
  g.add(rim);

  // Center shield boss
  const boss = new THREE.Mesh(
    new THREE.SphereGeometry(width * 0.18, 12, 8),
    mats.trim
  );
  boss.scale.set(1, 1, 0.55);
  boss.position.set(0, height * 0.08, 0.028);
  g.add(boss);

  return g;
}

function buildTowerShield(mats: FactionMaterials): THREE.Group {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.055), mats.armor);
  g.add(main);

  // Trim rails
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.075), mats.trim);
  frameTop.position.y = 0.34;
  g.add(frameTop);

  const frameBot = frameTop.clone();
  frameBot.position.y = -0.34;
  g.add(frameBot);

  const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.66, 0.08), mats.trim);
  g.add(centerBar);

  // Crenellation teeth along shield crown
  for (let i = -1; i <= 1; i++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.08, 0.065), mats.armor);
    tooth.position.set(i * 0.145, 0.4, 0);
    g.add(tooth);
  }

  return g;
}

function buildWarhammer(mats: FactionMaterials): { group: THREE.Group; tip: THREE.Object3D } {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.028, 0.88, 10),
    mats.leather
  );
  shaft.position.y = 0.32;
  g.add(shaft);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.08, 8),
    mats.trim
  );
  collar.position.y = 0.72;
  g.add(collar);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.14), mats.steelBlade);
  head.position.y = 0.76;
  g.add(head);

  const capL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.17, 0.17), mats.trim);
  capL.position.set(-0.14, 0.76, 0);
  g.add(capL);
  const capR = capL.clone();
  capR.position.x = 0.14;
  g.add(capR);

  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), mats.steelBlade);
  spike.position.y = 0.91;
  g.add(spike);

  const tip = new THREE.Object3D();
  tip.position.set(0.16, 0.76, 0);
  g.add(tip);

  return { group: g, tip };
}

function buildCape(
  widthTop: number,
  widthBot: number,
  length: number,
  mats: FactionMaterials
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(widthBot, length, 6, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = (length / 2 - y) / length; // 0 at top, 1 at bottom
    const x = pos.getX(i);
    const widthFactor = THREE.MathUtils.lerp(widthTop / widthBot, 1.0, t);
    pos.setX(i, x * widthFactor);
    // Natural outward billow curve
    pos.setZ(i, -t * 0.18 - Math.sin(t * Math.PI) * 0.05);
  }
  geo.translate(0, -length / 2, 0);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mats.cloth);
}

function buildArmoredLeg(
  thighH: number,
  shinH: number,
  thickness: number,
  mats: FactionMaterials
): THREE.Group {
  const leg = new THREE.Group();
  const thigh = new THREE.Mesh(
    new THREE.CylinderGeometry(thickness, thickness * 0.85, thighH, 8),
    mats.armorDark
  );
  thigh.position.y = -thighH / 2;
  leg.add(thigh);

  const knee = new THREE.Mesh(
    new THREE.SphereGeometry(thickness * 0.88, 10, 8),
    mats.trim
  );
  knee.position.set(0, -thighH, 0.015);
  leg.add(knee);

  const shin = new THREE.Mesh(
    new THREE.CylinderGeometry(thickness * 0.85, thickness * 0.72, shinH, 8),
    mats.armor
  );
  shin.position.y = -thighH - shinH / 2;
  leg.add(shin);

  const boot = new THREE.Mesh(
    new THREE.BoxGeometry(thickness * 1.5, 0.065, thickness * 2.2),
    mats.leather
  );
  boot.position.set(0, -thighH - shinH + 0.025, 0.04);
  leg.add(boot);

  return leg;
}

function buildPAWN(mats: FactionMaterials): Omit<WarriorRig, "id" | "color" | "type" | "root" | "plinth" | "contactShadow" | "idlePhase" | "baseFacingY"> {
  const model = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.42;
  model.add(body);

  // Articulated legs
  const leftLeg = buildArmoredLeg(0.2, 0.2, 0.062, mats);
  leftLeg.position.set(-0.085, 0.42, 0);
  model.add(leftLeg);

  const rightLeg = buildArmoredLeg(0.2, 0.2, 0.062, mats);
  rightLeg.position.set(0.085, 0.42, 0);
  model.add(rightLeg);

  // Armored cuirass & waist tabard
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.13, 0.34, 8),
    mats.armor
  );
  torso.position.y = 0.17;
  body.add(torso);

  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.26), mats.cloth);
  tabard.position.y = 0.0;
  body.add(tabard);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.148, 0.045, 8),
    mats.leather
  );
  belt.position.y = 0.03;
  body.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.03), mats.trim);
  buckle.position.set(0, 0.03, 0.145);
  body.add(buckle);

  // Pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.095, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65);
  const pL = new THREE.Mesh(pauldronGeo, mats.armor);
  pL.position.set(-0.18, 0.32, 0);
  pL.rotation.z = 0.4;
  body.add(pL);
  const pR = pL.clone();
  pR.position.x = 0.18;
  pR.rotation.z = -0.4;
  body.add(pR);

  // Head & medieval barbute helmet
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0);
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.08, 8), mats.armorDark);
  head.add(neck);

  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.19, 10), mats.armor);
  helm.position.y = 0.1;
  head.add(helm);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.024, 10), mats.trim);
  brim.position.y = 0.025;
  head.add(brim);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.106, 12, 8), mats.armor);
  dome.position.y = 0.18;
  head.add(dome);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.04), mats.visorGlow);
  visor.position.set(0, 0.1, 0.098);
  head.add(visor);

  // Small crest plume
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.15, 6), mats.cloth);
  plume.position.set(0, 0.3, -0.02);
  plume.rotation.x = -0.3;
  head.add(plume);

  // Right arm with broadsword
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.21, 0.31, 0);
  body.add(rightArm);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.28, 8), mats.armorDark);
  rUpper.position.y = -0.13;
  rightArm.add(rUpper);

  const rGauntlet = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mats.trim);
  rGauntlet.position.y = -0.26;
  rightArm.add(rGauntlet);

  const { group: sword, tip } = buildSword(0.46, 0.032, 0.16, mats);
  sword.position.set(0, -0.27, 0.04);
  sword.rotation.x = Math.PI * 0.38;
  rightArm.add(sword);
  rightArm.rotation.set(-0.35, 0, -0.16);

  // Left arm with kite shield
  const leftArm = new THREE.Group();
  leftArm.position.set(0.21, 0.31, 0);
  body.add(leftArm);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.26, 8), mats.armorDark);
  lUpper.position.y = -0.12;
  leftArm.add(lUpper);

  const shield = buildKiteShield(0.32, 0.48, mats);
  shield.position.set(0.05, -0.14, 0.14);
  shield.rotation.y = 0.28;
  leftArm.add(shield);
  leftArm.rotation.set(-0.28, 0.15, 0.12);

  return { model, body, head, rightArm, leftArm, leftLeg, rightLeg, weaponTip: tip };
}

function buildROOK(mats: FactionMaterials): Omit<WarriorRig, "id" | "color" | "type" | "root" | "plinth" | "contactShadow" | "idlePhase" | "baseFacingY"> {
  const model = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.46;
  model.add(body);

  const leftLeg = buildArmoredLeg(0.22, 0.24, 0.082, mats);
  leftLeg.position.set(-0.12, 0.46, 0);
  model.add(leftLeg);

  const rightLeg = buildArmoredLeg(0.22, 0.24, 0.082, mats);
  rightLeg.position.set(0.12, 0.46, 0);
  model.add(rightLeg);

  // Heavy fortified chest plate
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.28), mats.armor);
  chest.position.y = 0.24;
  body.add(chest);

  const trimBand = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.3), mats.trim);
  trimBand.position.y = 0.1;
  body.add(trimBand);

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.24, 8), mats.cloth);
  skirt.position.y = -0.02;
  body.add(skirt);

  // Fortified turret shoulder bastions
  for (const dir of [-1, 1]) {
    const bastion = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.22, 6), mats.armor);
    bastion.position.set(dir * 0.27, 0.44, 0);
    body.add(bastion);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.04, 6), mats.trim);
    rim.position.set(dir * 0.27, 0.54, 0);
    body.add(rim);
  }

  // Great helm with crenellated rook crown
  const head = new THREE.Group();
  head.position.set(0, 0.5, 0);
  body.add(head);

  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.145, 0.26, 8), mats.armor);
  helm.position.y = 0.13;
  head.add(helm);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.055), mats.trim);
    merlon.position.set(Math.cos(a) * 0.105, 0.285, Math.sin(a) * 0.105);
    head.add(merlon);
  }

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.04), mats.visorGlow);
  visor.position.set(0, 0.13, 0.128);
  head.add(visor);

  // Heavy cape
  const cape = buildCape(0.32, 0.52, 0.62, mats);
  cape.position.set(0, 0.42, -0.15);
  body.add(cape);

  // Right arm with massive warhammer
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.29, 0.36, 0);
  body.add(rightArm);
  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.32, 8), mats.armorDark);
  rArm.position.y = -0.15;
  rightArm.add(rArm);

  const { group: hammer, tip } = buildWarhammer(mats);
  hammer.position.set(0, -0.25, 0.08);
  hammer.rotation.x = Math.PI * 0.26;
  rightArm.add(hammer);
  rightArm.rotation.set(-0.25, 0, -0.12);

  // Left arm with towering shield
  const leftArm = new THREE.Group();
  leftArm.position.set(0.29, 0.36, 0);
  body.add(leftArm);
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.3, 8), mats.armorDark);
  lArm.position.y = -0.14;
  leftArm.add(lArm);

  const shield = buildTowerShield(mats);
  shield.position.set(0.08, -0.05, 0.22);
  shield.rotation.y = 0.22;
  leftArm.add(shield);

  return { model, body, head, rightArm, leftArm, leftLeg, rightLeg, cape, weaponTip: tip };
}

function buildKNIGHT(mats: FactionMaterials): Omit<WarriorRig, "id" | "color" | "type" | "root" | "plinth" | "contactShadow" | "idlePhase" | "baseFacingY"> {
  const model = new THREE.Group();
  const horseBody = new THREE.Group();
  horseBody.position.y = 0.56;
  model.add(horseBody);

  // Sculpted armored warhorse torso
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.44, 6, 12), mats.horseCoat);
  barrel.rotation.x = Math.PI / 2;
  horseBody.add(barrel);

  // Horse caparison / battle blanket
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.42), mats.cloth);
  blanket.position.y = -0.02;
  horseBody.add(blanket);

  const trimBand = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.44), mats.trim);
  trimBand.position.y = -0.12;
  horseBody.add(trimBand);

  // Arched horse neck
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.14, 0.25);
  neckGroup.rotation.x = -0.45;
  horseBody.add(neckGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.145, 0.36, 10), mats.horseCoat);
  neck.position.y = 0.15;
  neckGroup.add(neck);

  // Horse head & armored chamfron
  const horseHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.3), mats.horseCoat);
  horseHead.position.set(0, 0.34, 0.09);
  horseHead.rotation.x = 0.58;
  neckGroup.add(horseHead);

  const chamfron = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.045, 0.28), mats.trim);
  chamfron.position.set(0, 0.4, 0.11);
  chamfron.rotation.x = 0.58;
  neckGroup.add(chamfron);

  // Mane & ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 5), mats.horseCoat);
    ear.position.set(side * 0.048, 0.45, 0.01);
    neckGroup.add(ear);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.38, 7), mats.armorDark);
  tail.position.set(0, -0.05, -0.4);
  tail.rotation.x = -0.4;
  horseBody.add(tail);

  // 4 articulated horse legs for realistic galloping
  const horseLegs: THREE.Group[] = [];
  const legCoords: [number, number][] = [
    [-0.12, 0.24],
    [0.12, 0.24],
    [-0.12, -0.24],
    [0.12, -0.24],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Group();
    leg.position.set(lx, -0.08, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.036, 0.3, 8), mats.horseCoat);
    upper.position.y = -0.15;
    leg.add(upper);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.22, 8), mats.armorDark);
    lower.position.y = -0.37;
    leg.add(lower);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.05, 8), mats.trim);
    hoof.position.y = -0.47;
    leg.add(hoof);
    horseBody.add(leg);
    horseLegs.push(leg);
  }

  // Armored Rider mounted atop saddle
  const body = new THREE.Group();
  body.position.set(0, 0.2, -0.02);
  horseBody.add(body);

  const riderTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.12, 0.32, 8), mats.armor);
  riderTorso.position.y = 0.18;
  body.add(riderTorso);

  const riderTabard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.24), mats.cloth);
  riderTabard.position.y = 0.12;
  body.add(riderTabard);

  const head = new THREE.Group();
  head.position.set(0, 0.42, 0);
  body.add(head);

  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), mats.armor);
  helm.position.y = 0.08;
  head.add(helm);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.05), mats.visorGlow);
  visor.position.set(0, 0.075, 0.095);
  head.add(visor);

  // Flowing knight plume crest
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.22), mats.cloth);
  crest.position.set(0, 0.2, -0.03);
  head.add(crest);

  const cape = buildCape(0.24, 0.36, 0.46, mats);
  cape.position.set(0, 0.32, -0.14);
  body.add(cape);

  // Right arm with couched jousting lance
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.18, 0.3, 0.02);
  body.add(rightArm);

  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.22, 8), mats.armorDark);
  rArm.position.y = -0.08;
  rightArm.add(rArm);

  const lance = new THREE.Group();
  lance.position.set(-0.02, -0.1, 0.06);
  lance.rotation.x = Math.PI * 0.45;
  const shaft = new THREE.Mesh(new THREE.ConeGeometry(0.036, 1.12, 8), mats.steelBlade);
  shaft.position.y = 0.46;
  lance.add(shaft);
  const vamplate = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 8), mats.trim);
  vamplate.position.y = 0.02;
  lance.add(vamplate);
  rightArm.add(lance);

  const tip = new THREE.Object3D();
  tip.position.set(0, 1.02, 0);
  lance.add(tip);

  // Left arm with heater shield
  const leftArm = new THREE.Group();
  leftArm.position.set(0.18, 0.3, 0.02);
  body.add(leftArm);
  const shield = buildKiteShield(0.28, 0.4, mats);
  shield.position.set(0.08, -0.08, 0.12);
  shield.rotation.y = 0.5;
  leftArm.add(shield);

  return { model, body, head, rightArm, leftArm, cape, horseBody, horseLegs, weaponTip: tip };
}

function buildBISHOP(mats: FactionMaterials): Omit<WarriorRig, "id" | "color" | "type" | "root" | "plinth" | "contactShadow" | "idlePhase" | "baseFacingY"> {
  const model = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.14;
  model.add(body);

  // Flowing royal vestment robe via LatheGeometry
  const robePoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.23, 0.24),
    new THREE.Vector2(0.16, 0.56),
    new THREE.Vector2(0.17, 0.84),
    new THREE.Vector2(0.12, 0.96),
    new THREE.Vector2(0.0, 0.96),
  ];
  const robe = new THREE.Mesh(new THREE.LatheGeometry(robePoints, 16), mats.cloth);
  body.add(robe);

  // Gold embroidered stole down front
  const stole = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.86, 0.34), mats.trim);
  stole.position.y = 0.44;
  stole.scale.set(1, 1, 0.92);
  body.add(stole);

  // Layered armored shoulder mantle
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.25, 0.18, 12), mats.armor);
  mantle.position.y = 0.88;
  body.add(mantle);

  // Head & tall sculpted priest mitre crown
  const head = new THREE.Group();
  head.position.set(0, 1.0, 0);
  body.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), mats.skin);
  face.position.y = 0.08;
  head.add(face);

  const mitreBase = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.11, 0.12, 10), mats.trim);
  mitreBase.position.y = 0.16;
  head.add(mitreBase);

  const mitre = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 8), mats.armor);
  mitre.scale.set(0.82, 1, 1.15);
  mitre.position.y = 0.36;
  head.add(mitre);

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), mats.trim);
  finial.position.y = 0.56;
  head.add(finial);

  const cape = buildCape(0.24, 0.44, 0.82, mats);
  cape.position.set(0, 0.92, -0.14);
  body.add(cape);

  // Right arm holding arcane staff with glowing crystal orb
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.21, 0.84, 0);
  body.add(rightArm);

  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 0.3, 8), mats.cloth);
  rSleeve.position.y = -0.14;
  rightArm.add(rSleeve);

  const staff = new THREE.Group();
  staff.position.set(-0.02, -0.24, 0.06);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.38, 10), mats.trim);
  pole.position.y = 0.14;
  staff.add(pole);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 20), mats.trim);
  halo.position.y = 0.92;
  staff.add(halo);

  const magicOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 2), mats.magicOrb);
  magicOrb.position.y = 0.92;
  staff.add(magicOrb);

  const tip = new THREE.Object3D();
  tip.position.set(0, 0.92, 0);
  staff.add(tip);

  rightArm.add(staff);
  rightArm.rotation.set(-0.18, 0, -0.12);

  // Left arm casting pose
  const leftArm = new THREE.Group();
  leftArm.position.set(0.21, 0.84, 0);
  body.add(leftArm);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 0.28, 8), mats.cloth);
  lSleeve.position.y = -0.13;
  leftArm.add(lSleeve);
  const handOrb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mats.magicOrb);
  handOrb.position.set(0, -0.28, 0.04);
  leftArm.add(handOrb);
  leftArm.rotation.set(-0.55, 0, 0.22);

  return { model, body, head, rightArm, leftArm, cape, magicOrb, weaponTip: tip };
}

function buildQUEEN(mats: FactionMaterials): Omit<WarriorRig, "id" | "color" | "type" | "root" | "plinth" | "contactShadow" | "idlePhase" | "baseFacingY"> {
  const model = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.14;
  model.add(body);

  // Graceful armored battle skirt via LatheGeometry
  const skirtPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.14, 0.62),
    new THREE.Vector2(0.16, 0.84),
    new THREE.Vector2(0.18, 1.02),
    new THREE.Vector2(0.11, 1.12),
    new THREE.Vector2(0.0, 1.12),
  ];
  const baseBody = new THREE.Mesh(new THREE.LatheGeometry(skirtPoints, 18), mats.armor);
  body.add(baseBody);

  // Cloth overskirt panels
  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.62, 0.36), mats.cloth);
  tabard.position.y = 0.31;
  body.add(tabard);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.025, 8, 18), mats.trim);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.64;
  body.add(belt);

  // Sculpted winged pauldrons
  for (const dir of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), mats.trim);
    p.scale.set(1.2, 0.72, 1.0);
    p.position.set(dir * 0.21, 1.01, 0);
    p.rotation.z = -dir * 0.28;
    body.add(p);
  }

  // Head & regal coronet crown
  const head = new THREE.Group();
  head.position.set(0, 1.15, 0);
  body.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), mats.skin);
  face.position.y = 0.09;
  head.add(face);

  // Flowing sculpted hair
  const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.135, 0.24, 10), mats.armorDark);
  hair.position.set(0, 0.04, -0.04);
  head.add(hair);

  // Tiara coronet with 5 sharp points
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 8, 18), mats.trim);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 0.175;
  head.add(crownRing);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const h = i % 2 === 0 ? 0.15 : 0.09;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.022, h, 5), mats.trim);
    spire.position.set(Math.cos(a) * 0.095, 0.18 + h / 2, Math.sin(a) * 0.095);
    head.add(spire);
  }
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), mats.magicOrb);
  crownGem.position.set(0, 0.23, 0.095);
  head.add(crownGem);

  // Sweeping royal cape
  const cape = buildCape(0.28, 0.56, 0.96, mats);
  cape.position.set(0, 1.04, -0.15);
  body.add(cape);

  // Right arm with ornate royal greatsword
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.22, 0.98, 0);
  body.add(rightArm);
  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.34, 8), mats.armor);
  rArm.position.y = -0.16;
  rightArm.add(rArm);

  const { group: sword, tip } = buildSword(0.84, 0.044, 0.24, mats);
  sword.position.set(-0.02, -0.31, 0.06);
  sword.rotation.x = Math.PI * 0.34;
  rightArm.add(sword);
  rightArm.rotation.set(-0.32, 0, -0.2);

  // Left arm poise
  const leftArm = new THREE.Group();
  leftArm.position.set(0.22, 0.98, 0);
  body.add(leftArm);
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.32, 8), mats.armor);
  lArm.position.y = -0.15;
  leftArm.add(lArm);
  const shield = buildKiteShield(0.26, 0.38, mats);
  shield.position.set(0.04, -0.16, 0.1);
  shield.rotation.y = 0.25;
  leftArm.add(shield);
  leftArm.rotation.set(-0.22, 0.1, 0.18);

  return { model, body, head, rightArm, leftArm, cape, weaponTip: tip };
}

function buildKING(mats: FactionMaterials): Omit<WarriorRig, "id" | "color" | "type" | "root" | "plinth" | "contactShadow" | "idlePhase" | "baseFacingY"> {
  const model = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.48;
  model.add(body);

  const leftLeg = buildArmoredLeg(0.24, 0.24, 0.078, mats);
  leftLeg.position.set(-0.115, 0.48, 0);
  model.add(leftLeg);

  const rightLeg = buildArmoredLeg(0.24, 0.24, 0.078, mats);
  rightLeg.position.set(0.115, 0.48, 0);
  model.add(rightLeg);

  // Commanding fluted royal breastplate
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.165, 0.56, 10), mats.armor);
  chest.position.y = 0.3;
  body.add(chest);

  const surcoat = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.48, 0.34), mats.cloth);
  surcoat.position.y = 0.16;
  body.add(surcoat);

  // Fur-trimmed imperial mantle collar
  const mantle = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.055, 8, 16), mats.trim);
  mantle.rotation.x = Math.PI / 2;
  mantle.position.y = 0.56;
  body.add(mantle);

  for (const dir of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), mats.trim);
    p.scale.set(1.2, 0.85, 1.0);
    p.position.set(dir * 0.27, 0.52, 0);
    body.add(p);
  }

  // Head & grand imperial crown with cross finial
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0);
  body.add(head);

  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.128, 0.22, 10), mats.armor);
  helm.position.y = 0.11;
  head.add(helm);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.025, 0.045), mats.visorGlow);
  visor.position.set(0, 0.12, 0.115);
  head.add(visor);

  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.122, 0.09, 8), mats.trim);
  crownBase.position.y = 0.25;
  head.add(crownBase);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const h = i % 2 === 0 ? 0.13 : 0.07;
    const point = new THREE.Mesh(new THREE.ConeGeometry(0.024, h, 4), mats.trim);
    point.position.set(Math.cos(a) * 0.11, 0.295 + h / 2, Math.sin(a) * 0.11);
    head.add(point);
  }

  const orbTop = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mats.magicOrb);
  orbTop.position.y = 0.43;
  head.add(orbTop);

  // Regal cross finial
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.025), mats.trim);
  crossV.position.y = 0.52;
  head.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.025, 0.025), mats.trim);
  crossH.position.y = 0.54;
  head.add(crossH);

  // Flowing royal king cape
  const cape = buildCape(0.36, 0.64, 0.96, mats);
  cape.position.set(0, 0.56, -0.18);
  body.add(cape);

  // Right arm holding sovereign greatsword
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.28, 0.48, 0);
  body.add(rightArm);
  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.36, 8), mats.armorDark);
  rArm.position.y = -0.16;
  rightArm.add(rArm);

  const { group: sword, tip } = buildSword(0.92, 0.052, 0.28, mats);
  sword.position.set(-0.02, -0.32, 0.06);
  sword.rotation.x = Math.PI * 0.3;
  rightArm.add(sword);
  rightArm.rotation.set(-0.28, 0, -0.18);

  // Left arm holding royal scepter/crest shield
  const leftArm = new THREE.Group();
  leftArm.position.set(0.28, 0.48, 0);
  body.add(leftArm);
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.34, 8), mats.armorDark);
  lArm.position.y = -0.15;
  leftArm.add(lArm);

  const scepter = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.62, 8), mats.trim);
  scepter.position.set(0.02, -0.18, 0.08);
  scepter.rotation.x = Math.PI * 0.35;
  leftArm.add(scepter);
  const scepterOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 1), mats.magicOrb);
  scepterOrb.position.set(0.02, -0.02, 0.34);
  leftArm.add(scepterOrb);

  return { model, body, head, rightArm, leftArm, leftLeg, rightLeg, cape, weaponTip: tip };
}

export function createWarriorPiece(
  id: string,
  color: Color,
  type: PieceSymbol,
  mats: FactionMaterials,
  contactShadowTex: THREE.CanvasTexture
): WarriorRig {
  const root = new THREE.Group();
  root.userData.pieceId = id;

  const plinthRadius =
    type === "k" ? 0.38 : type === "q" ? 0.36 : type === "r" ? 0.35 : type === "n" ? 0.37 : 0.31;
  const plinth = buildPlinth(plinthRadius, mats);
  root.add(plinth);

  const contactGeo = new THREE.PlaneGeometry(plinthRadius * 2.55, plinthRadius * 2.55);
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.008;
  root.add(contactShadow);

  let built;
  switch (type) {
    case "p":
      built = buildPAWN(mats);
      break;
    case "r":
      built = buildROOK(mats);
      break;
    case "n":
      built = buildKNIGHT(mats);
      break;
    case "b":
      built = buildBISHOP(mats);
      break;
    case "q":
      built = buildQUEEN(mats);
      break;
    case "k":
      built = buildKING(mats);
      break;
  }

  // White stands at rank 1-2 (+Z), faces -Z (PI). Black faces +Z (0).
  const baseFacingY = color === "w" ? Math.PI : 0;
  built.model.rotation.y = baseFacingY;
  root.add(built.model);

  shadowFlag(plinth, true, true);
  shadowFlag(built.model, true, true);

  return {
    id,
    color,
    type,
    root,
    plinth,
    contactShadow,
    idlePhase: Math.random() * Math.PI * 2,
    baseFacingY,
    ...built,
  };
}
