import * as THREE from "three";
import type {
  VehicleCatalogItem,
  VehicleCustomization,
  WheelStyle,
} from "../types";
import type { RacingTexturePack } from "./textures";

export interface BuiltCarRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  wheelPivots: [THREE.Group, THREE.Group, THREE.Group, THREE.Group]; // FL, FR, RL, RR
  wheelSpinners: [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  steeringWheel: THREE.Group;
  brakeLightMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  headlightBeam: THREE.SpotLight | null;
  flameCones: THREE.Mesh[];
  paintMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshStandardMaterial;
  cockpitAnchor: THREE.Vector3;
  hoodAnchor: THREE.Vector3;
  contactShadow: THREE.Mesh;
  dispose: () => void;
}

function createWheelMesh(
  radius: number,
  width: number,
  style: WheelStyle,
  accentMat: THREE.MeshStandardMaterial,
  tireMat: THREE.MeshStandardMaterial,
  rimMat: THREE.MeshStandardMaterial,
  rotorMat: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();

  // Tire outer shell (rotated so wheel axis is X)
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  g.add(tire);

  // Sidewall lip ring
  const lipGeo = new THREE.TorusGeometry(radius * 0.72, radius * 0.055, 8, 22);
  lipGeo.rotateY(Math.PI / 2);
  const lipL = new THREE.Mesh(lipGeo, rimMat);
  lipL.position.x = width * 0.42;
  g.add(lipL);
  const lipR = lipL.clone();
  lipR.position.x = -width * 0.42;
  g.add(lipR);

  // Brake rotor disc inside
  const rotorGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width * 0.2, 16);
  rotorGeo.rotateZ(Math.PI / 2);
  const rotor = new THREE.Mesh(rotorGeo, rotorMat);
  g.add(rotor);

  // Rim hub
  const hubGeo = new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, width * 0.88, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, accentMat);
  g.add(hub);

  // Spokes by style
  const spokeCount =
    style === "split5" ? 5 : style === "turbine" ? 8 : style === "mesh" ? 10 : 6;
  const spokeGeo =
    style === "aero"
      ? new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width * 0.14, 18)
      : new THREE.BoxGeometry(
          width * 0.16,
          radius * 0.66,
          style === "mesh" ? 0.032 : style === "turbine" ? 0.052 : 0.068
        );
  if (style === "aero") {
    spokeGeo.rotateZ(Math.PI / 2);
    const disc = new THREE.Mesh(spokeGeo, rimMat);
    disc.position.x = width * 0.32;
    g.add(disc);
    const disc2 = disc.clone();
    disc2.position.x = -width * 0.32;
    g.add(disc2);
  } else {
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.rotation.x = a + (style === "turbine" ? 0.35 : 0);
      spoke.position.set(
        width * 0.36,
        Math.cos(a) * radius * 0.35,
        Math.sin(a) * radius * 0.35
      );
      g.add(spoke);
      const spokeIn = spoke.clone();
      spokeIn.position.x = -width * 0.36;
      g.add(spokeIn);
    }
  }

  return g;
}

function buildBodyProfileShape(item: VehicleCatalogItem): THREE.Shape {
  const halfL = item.specs.length * 0.5;
  const h = item.specs.height;
  const sil = item.silhouette;

  // Profile in XY where X = longitudinal (+X = front +Z after rotateY), Y = height
  const shape = new THREE.Shape();
  if (sil === "hatch") {
    shape.moveTo(-halfL, 0.22);
    shape.lineTo(halfL, 0.2);
    shape.lineTo(halfL + 0.06, 0.44);
    shape.lineTo(halfL - 0.12, 0.72);
    shape.lineTo(halfL * 0.42, 0.86);
    shape.lineTo(halfL * 0.05, h);
    shape.lineTo(-halfL * 0.72, h - 0.02);
    shape.lineTo(-halfL * 0.96, 0.84);
    shape.lineTo(-halfL - 0.04, 0.34);
  } else if (sil === "coupe") {
    shape.moveTo(-halfL, 0.2);
    shape.lineTo(halfL, 0.18);
    shape.lineTo(halfL + 0.08, 0.42);
    shape.lineTo(halfL - 0.22, 0.72);
    shape.lineTo(halfL * 0.3, 0.82);
    shape.lineTo(-halfL * 0.05, h);
    shape.lineTo(-halfL * 0.52, h - 0.06);
    shape.lineTo(-halfL * 0.94, 0.78);
    shape.lineTo(-halfL - 0.05, 0.3);
  } else if (sil === "mid") {
    shape.moveTo(-halfL, 0.18);
    shape.lineTo(halfL, 0.16);
    shape.lineTo(halfL + 0.12, 0.34);
    shape.lineTo(halfL * 0.65, 0.62);
    shape.lineTo(halfL * 0.28, 0.72);
    shape.lineTo(-halfL * 0.08, h);
    shape.lineTo(-halfL * 0.58, h - 0.12);
    shape.lineTo(-halfL * 0.98, 0.7);
    shape.lineTo(-halfL - 0.06, 0.28);
  } else if (sil === "hyper") {
    shape.moveTo(-halfL, 0.16);
    shape.lineTo(halfL + 0.04, 0.14);
    shape.lineTo(halfL + 0.16, 0.3);
    shape.lineTo(halfL * 0.6, 0.56);
    shape.lineTo(halfL * 0.26, 0.68);
    shape.lineTo(-halfL * 0.06, h);
    shape.lineTo(-halfL * 0.45, h - 0.08);
    shape.lineTo(-halfL * 0.95, 0.62);
    shape.lineTo(-halfL - 0.08, 0.24);
  } else {
    // LMP prototype racer
    shape.moveTo(-halfL, 0.14);
    shape.lineTo(halfL + 0.08, 0.12);
    shape.lineTo(halfL + 0.2, 0.26);
    shape.lineTo(halfL * 0.56, 0.52);
    shape.lineTo(halfL * 0.2, 0.62);
    shape.lineTo(-halfL * 0.08, h);
    shape.lineTo(-halfL * 0.48, h - 0.1);
    shape.lineTo(-halfL * 0.98, 0.54);
    shape.lineTo(-halfL - 0.1, 0.22);
  }
  shape.closePath();
  return shape;
}

export function buildVehicleModel(
  item: VehicleCatalogItem,
  custom: VehicleCustomization,
  textures: RacingTexturePack,
  options?: { isGhost?: boolean; enableSpotlight?: boolean }
): BuiltCarRig {
  const isGhost = Boolean(options?.isGhost);
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const w = item.specs.width + (custom.bodyKit === "widebody" ? 0.16 : custom.bodyKit === "sport" ? 0.07 : 0);
  const l = item.specs.length;
  const h = item.specs.height;
  const wheelR = item.specs.wheelRadius;
  const halfTrack = (item.specs.trackWidth + (custom.bodyKit === "widebody" ? 0.12 : 0)) * 0.5;
  const halfBase = item.specs.wheelbase * 0.5;

  // Materials
  const paintMat = isGhost
    ? new THREE.MeshPhysicalMaterial({
        color: 0x22d3ee,
        emissive: 0x0891b2,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.34,
        roughness: 0.15,
        metalness: 0.2,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(custom.paintColor),
        metalness: custom.finish === "matte" ? 0.18 : 0.78,
        roughness: custom.finish === "matte" ? 0.62 : custom.finish === "pearl" ? 0.22 : 0.3,
        clearcoat: custom.finish === "matte" ? 0.05 : 1.0,
        clearcoatRoughness: custom.finish === "pearl" ? 0.06 : 0.12,
        envMapIntensity: 1.3,
      });

  const accentMat = isGhost
    ? paintMat
    : new THREE.MeshStandardMaterial({
        color: new THREE.Color(custom.accentColor),
        metalness: 0.65,
        roughness: 0.28,
      });

  const carbonMat = isGhost
    ? paintMat
    : new THREE.MeshStandardMaterial({
        map: textures.carbonMap,
        color: 0x2a2f38,
        metalness: 0.42,
        roughness: 0.38,
      });

  const glassMat = isGhost
    ? paintMat
    : new THREE.MeshPhysicalMaterial({
        color: 0x0b1220,
        metalness: 0.1,
        roughness: 0.06,
        transparent: true,
        opacity: 0.62,
        clearcoat: 1.0,
        envMapIntensity: 1.5,
        depthWrite: false,
      });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.88,
    metalness: 0.04,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.9,
    roughness: 0.2,
  });

  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.82,
    roughness: 0.35,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xdff6ff,
    emissiveIntensity: isGhost ? 0 : 2.2,
    roughness: 0.15,
    metalness: 0.1,
  });

  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x5f0f17,
    emissive: 0xef4444,
    emissiveIntensity: isGhost ? 0 : 0.75,
    roughness: 0.2,
  });

  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0x181b22,
    roughness: 0.82,
    metalness: 0.12,
  });

  const dashScreenMat = new THREE.MeshStandardMaterial({
    map: textures.dashboardTex,
    emissiveMap: textures.dashboardTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });

  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // 1. Primary sculpted chassis extrusion (facing +Z after rotation)
  const profileShape = buildBodyProfileShape(item);
  const bodyDepth = w * 0.84;
  const bodyGeo = new THREE.ExtrudeGeometry(profileShape, {
    depth: bodyDepth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 8,
  });
  bodyGeo.translate(0, 0, -bodyDepth * 0.5);
  bodyGeo.rotateY(-Math.PI / 2); // Map +X front to +Z world forward
  const mainBody = new THREE.Mesh(bodyGeo, paintMat);
  mainBody.castShadow = !isGhost;
  mainBody.receiveShadow = !isGhost;
  chassisGroup.add(mainBody);

  // 2. Sculpted wide fenders / wheel arch bulges
  const archGeo = new THREE.BoxGeometry(0.22, 0.34, wheelR * 2.18);
  const archPositions: [number, number, number][] = [
    [-halfTrack + 0.02, wheelR + 0.15, halfBase],
    [halfTrack - 0.02, wheelR + 0.15, halfBase],
    [-halfTrack + 0.02, wheelR + 0.16, -halfBase],
    [halfTrack - 0.02, wheelR + 0.16, -halfBase],
  ];
  for (const [ax, ay, az] of archPositions) {
    const arch = new THREE.Mesh(archGeo, paintMat);
    arch.position.set(ax, ay, az);
    arch.castShadow = !isGhost;
    chassisGroup.add(arch);
  }

  // 3. Lower aerodynamic carbon skirt, front splitter & rear diffuser
  const splitter = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, 0.06, 0.72),
    carbonMat
  );
  splitter.position.set(0, 0.16, l * 0.44);
  chassisGroup.add(splitter);

  const skirtGeo = new THREE.BoxGeometry(0.14, 0.11, l * 0.56);
  const skirtL = new THREE.Mesh(skirtGeo, carbonMat);
  skirtL.position.set(-w * 0.49, 0.19, 0);
  chassisGroup.add(skirtL);
  const skirtR = skirtL.clone();
  skirtR.position.x = w * 0.49;
  chassisGroup.add(skirtR);

  const diffuser = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.92, 0.2, 0.42),
    carbonMat
  );
  diffuser.position.set(0, 0.22, -l * 0.47);
  chassisGroup.add(diffuser);

  // Diffuser fins
  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.34), accentMat);
    fin.position.set(i * (w * 0.16), 0.18, -l * 0.51);
    chassisGroup.add(fin);
  }

  // 4. Livery racing stripes
  if (custom.livery !== "clean" && !isGhost) {
    const stripeLen = l * 0.96;
    if (custom.livery === "stripe" || custom.livery === "racing") {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, stripeLen), accentMat);
      s.position.set(0, h - 0.19, 0);
      chassisGroup.add(s);
    }
    if (custom.livery === "dual" || custom.livery === "racing") {
      const sg = new THREE.BoxGeometry(0.12, 0.02, stripeLen);
      const sl = new THREE.Mesh(sg, accentMat);
      sl.position.set(-0.22, 0.68, l * 0.08);
      chassisGroup.add(sl);
      const sr = sl.clone();
      sr.position.x = 0.22;
      chassisGroup.add(sr);
    }
    if (custom.livery === "racing") {
      const doorBandGeo = new THREE.BoxGeometry(0.03, 0.16, l * 0.46);
      const dbl = new THREE.Mesh(doorBandGeo, accentMat);
      dbl.position.set(-w * 0.5 + 0.01, 0.46, 0);
      chassisGroup.add(dbl);
      const dbr = dbl.clone();
      dbr.position.x = w * 0.5 - 0.01;
      chassisGroup.add(dbr);
    }
  }

  // 5. Greenhouse glass canopy + interior cockpit for functional Cockpit Cam
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.78, h * 0.36, l * 0.42),
    glassMat
  );
  canopy.position.set(0, h * 0.78, -l * 0.03);
  canopy.renderOrder = 3;
  chassisGroup.add(canopy);

  if (!isGhost) {
    // Cockpit dashboard & glowing telemetry panel
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, 0.18, 0.38),
      interiorMat
    );
    dash.position.set(0, h * 0.66, l * 0.16);
    chassisGroup.add(dash);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.12),
      dashScreenMat
    );
    screen.position.set(-0.24, h * 0.71, l * 0.08);
    screen.rotation.y = Math.PI;
    screen.rotation.x = -0.25;
    chassisGroup.add(screen);

    // Bucket seats
    const seatGeo = new THREE.BoxGeometry(0.36, 0.42, 0.14);
    const seatL = new THREE.Mesh(seatGeo, interiorMat);
    seatL.position.set(-0.34, h * 0.54, -0.22);
    seatL.rotation.x = -0.18;
    chassisGroup.add(seatL);
    const seatR = seatL.clone();
    seatR.position.x = 0.34;
    chassisGroup.add(seatR);
  }

  // Animated steering wheel inside cockpit
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.26, h * 0.68, l * 0.03);
  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.018, 8, 18),
    carbonMat
  );
  steeringWheel.add(wheelRim);
  const wheelBar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.02), accentMat);
  steeringWheel.add(wheelBar);
  chassisGroup.add(steeringWheel);

  // 6. Wing mirrors with LED indicator tips
  const mirrorGeo = new THREE.BoxGeometry(0.22, 0.09, 0.13);
  const mirrorL = new THREE.Mesh(mirrorGeo, paintMat);
  mirrorL.position.set(-w * 0.5, h * 0.68, l * 0.14);
  chassisGroup.add(mirrorL);
  const mirrorR = mirrorL.clone();
  mirrorR.position.x = w * 0.5;
  chassisGroup.add(mirrorR);

  // 7. Rear spoiler (swappable style!)
  if (custom.spoilerStyle === "ducktail") {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.1, 0.24), carbonMat);
    lip.position.set(0, h * 0.66, -l * 0.46);
    lip.rotation.x = 0.32;
    chassisGroup.add(lip);
  } else if (custom.spoilerStyle === "gt" || custom.spoilerStyle === "swan") {
    const wingY = custom.spoilerStyle === "swan" ? h + 0.18 : h + 0.05;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.96, 0.055, 0.36),
      carbonMat
    );
    blade.position.set(0, wingY, -l * 0.45);
    blade.rotation.x = 0.09;
    blade.castShadow = !isGhost;
    chassisGroup.add(blade);

    const endPlateGeo = new THREE.BoxGeometry(0.035, 0.22, 0.44);
    const epL = new THREE.Mesh(endPlateGeo, accentMat);
    epL.position.set(-w * 0.48, wingY - 0.02, -l * 0.45);
    chassisGroup.add(epL);
    const epR = epL.clone();
    epR.position.x = w * 0.48;
    chassisGroup.add(epR);

    const strutGeo = new THREE.BoxGeometry(0.05, wingY - h * 0.55, 0.16);
    const stL = new THREE.Mesh(strutGeo, carbonMat);
    stL.position.set(-w * 0.24, (wingY + h * 0.55) * 0.5, -l * 0.43);
    chassisGroup.add(stL);
    const stR = stL.clone();
    stR.position.x = w * 0.24;
    chassisGroup.add(stR);
  }

  // 8. DRL Headlight blades & rear light bar
  const hlGeo = new THREE.BoxGeometry(0.42, 0.065, 0.12);
  const hlL = new THREE.Mesh(hlGeo, headlightMat);
  hlL.position.set(-w * 0.33, 0.42, l * 0.47);
  chassisGroup.add(hlL);
  const hlR = hlL.clone();
  hlR.position.x = w * 0.33;
  chassisGroup.add(hlR);

  const tlBar = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.84, 0.075, 0.08),
    brakeLightMat
  );
  tlBar.position.set(0, 0.54, -l * 0.49);
  chassisGroup.add(tlBar);

  // 9. Twin/Quad Exhaust tips & dynamic nitro flame cones
  const flameCones: THREE.Mesh[] = [];
  const exPositions =
    item.silhouette === "hyper" || item.silhouette === "lmp"
      ? [-0.32, -0.16, 0.16, 0.32]
      : [-0.42, 0.42];
  const pipeGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.2, 12);
  pipeGeo.rotateX(Math.PI / 2);
  const flameGeo = new THREE.ConeGeometry(0.065, 0.65, 10);
  flameGeo.rotateX(-Math.PI / 2);
  for (const ex of exPositions) {
    const pipe = new THREE.Mesh(pipeGeo, rimMat);
    pipe.position.set(ex, 0.26, -l * 0.52);
    chassisGroup.add(pipe);

    if (!isGhost) {
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(ex, 0.26, -l * 0.56 - 0.32);
      flame.visible = false;
      chassisGroup.add(flame);
      flameCones.push(flame);
    }
  }

  // Optional real headlight SpotLight beam (enabled only for player car)
  let headlightBeam: THREE.SpotLight | null = null;
  if (options?.enableSpotlight && !isGhost) {
    headlightBeam = new THREE.SpotLight(0xdff6ff, 0, 58, Math.PI * 0.22, 0.65, 1.4);
    headlightBeam.position.set(0, 0.62, l * 0.5);
    headlightBeam.target.position.set(0, 0.0, l * 0.5 + 24);
    chassisGroup.add(headlightBeam);
    chassisGroup.add(headlightBeam.target);
  }

  // 10. Four individual wheel pivots (steering) & spinners (rolling)
  const wheelCoords: [number, number, number][] = [
    [-halfTrack, wheelR, halfBase], // FL
    [halfTrack, wheelR, halfBase],  // FR
    [-halfTrack, wheelR, -halfBase], // RL
    [halfTrack, wheelR, -halfBase],  // RR
  ];
  const wheelPivots: THREE.Group[] = [];
  const wheelSpinners: THREE.Group[] = [];

  for (let i = 0; i < 4; i++) {
    const [wx, wy, wz] = wheelCoords[i];
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);
    const spinner = createWheelMesh(
      wheelR,
      i >= 2 ? 0.3 : 0.26,
      custom.wheelStyle,
      accentMat,
      tireMat,
      rimMat,
      rotorMat
    );
    pivot.add(spinner);
    root.add(pivot);
    wheelPivots.push(pivot);
    wheelSpinners.push(spinner);
  }

  // 11. Contact shadow grounding beneath chassis
  const shadowGeo = new THREE.PlaneGeometry(w * 1.38, l * 1.24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowTex,
    transparent: true,
    opacity: isGhost ? 0 : 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const cockpitAnchor = new THREE.Vector3(-0.26, h * 0.84, -0.22);
  const hoodAnchor = new THREE.Vector3(0, h * 0.72, l * 0.22);

  return {
    root,
    chassisGroup,
    wheelPivots: wheelPivots as [THREE.Group, THREE.Group, THREE.Group, THREE.Group],
    wheelSpinners: wheelSpinners as [THREE.Group, THREE.Group, THREE.Group, THREE.Group],
    steeringWheel,
    brakeLightMat,
    headlightMat,
    headlightBeam,
    flameCones,
    paintMat,
    accentMat,
    cockpitAnchor,
    hoodAnchor,
    contactShadow,
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      paintMat.dispose();
      if (!isGhost) {
        accentMat.dispose();
        carbonMat.dispose();
        glassMat.dispose();
      }
      tireMat.dispose();
      rimMat.dispose();
      rotorMat.dispose();
      headlightMat.dispose();
      brakeLightMat.dispose();
      interiorMat.dispose();
      dashScreenMat.dispose();
      flameMat.dispose();
      shadowMat.dispose();
    },
  };
}
