import { THREE } from '../engine';
import { RealisticMaterialLibrary, applyUV2ForAO } from './RealisticMaterials';

export interface PropContext {
  mats: RealisticMaterialLibrary;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}

/** Detailed articulated Hospital ICU Bed + IV Pole + Vitals Monitor */
export function createDetailedHospitalBed(ctx: PropContext): THREE.Group {
  const g = new THREE.Group();
  const steelMat = ctx.mats.get('brushedSteel');
  const darkMetal = ctx.mats.get('darkPowderMetal');
  const woodMat = ctx.mats.get('woodOak');
  const linenMat = ctx.mats.get('wovenFabric', { colorTint: 0xe2e8f0 });
  const blanketMat = ctx.mats.get('wovenFabric', { colorTint: 0x38bdf8 });

  // 4 Caster wheels + base chassis
  const wheelGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10));
  wheelGeo.rotateZ(Math.PI * 0.5);
  for (const wx of [-0.42, 0.42]) {
    for (const wz of [-0.95, 0.95]) {
      const wheel = new THREE.Mesh(wheelGeo, darkMetal);
      wheel.position.set(wx, 0.055, wz);
      g.add(wheel);
      const leg = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8)), steelMat);
      leg.position.set(wx, 0.25, wz);
      g.add(leg);
    }
  }

  const frame = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(0.98, 0.08, 2.08))), darkMetal);
  frame.position.y = 0.44;
  frame.castShadow = true;
  g.add(frame);

  // Mattress + Pillow + Folded Blanket
  const mattress = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(0.92, 0.16, 1.96))), linenMat);
  mattress.position.y = 0.56;
  mattress.castShadow = true;
  g.add(mattress);

  const blanket = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(0.95, 0.05, 1.24))), blanketMat);
  blanket.position.set(0, 0.64, 0.35);
  g.add(blanket);

  const pillow = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(0.56, 0.09, 0.34))), linenMat);
  pillow.position.set(0, 0.68, -0.7);
  pillow.rotation.x = 0.18;
  g.add(pillow);

  // Wooden Headboard & Footboard + Side Safety Rails
  const headboard = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(1.02, 0.58, 0.06))), woodMat);
  headboard.position.set(0, 0.72, -1.04);
  g.add(headboard);

  const footboard = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(1.02, 0.44, 0.06))), woodMat);
  footboard.position.set(0, 0.65, 1.04);
  g.add(footboard);

  for (const sx of [-0.51, 0.51]) {
    const railTop = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 1.12, 8)), steelMat);
    railTop.rotation.x = Math.PI * 0.5;
    railTop.position.set(sx, 0.78, -0.15);
    g.add(railTop);
  }

  // IV Stand + Drip Bag
  const ivPole = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.015, 0.02, 1.95, 8)), steelMat);
  ivPole.position.set(-0.62, 0.98, -0.82);
  g.add(ivPole);

  const ivBagMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78, roughness: 0.2 }),
  );
  const ivBag = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.11, 0.22, 0.05)), ivBagMat);
  ivBag.position.set(-0.56, 1.72, -0.82);
  g.add(ivBag);

  // Vitals Monitor Stand
  const monStand = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.025, 0.035, 1.18, 8)), darkMetal);
  monStand.position.set(0.68, 0.59, -0.78);
  g.add(monStand);

  const monBox = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.32, 0.24, 0.14)), darkMetal);
  monBox.position.set(0.68, 1.24, -0.78);
  monBox.rotation.y = -0.35;
  g.add(monBox);

  const screenMat = ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0x10b981 }));
  const monScreen = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.26, 0.17)), screenMat);
  monScreen.position.set(0.65, 1.24, -0.705);
  monScreen.rotation.y = -0.35;
  g.add(monScreen);

  return g;
}

/** Detailed Wheelchair with frame, spoked wheels, armrests, footrests */
export function createWheelchair(ctx: PropContext): THREE.Group {
  const g = new THREE.Group();
  const steelMat = ctx.mats.get('brushedSteel');
  const darkMetal = ctx.mats.get('darkPowderMetal');
  const cushionMat = ctx.mats.get('creasedLeather');

  const seat = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.46, 0.06, 0.44)), cushionMat);
  seat.position.set(0, 0.48, 0);
  g.add(seat);

  const back = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.46, 0.48, 0.05)), cushionMat);
  back.position.set(0, 0.74, -0.21);
  back.rotation.x = -0.1;
  g.add(back);

  const rimGeo = ctx.trackGeo(new THREE.TorusGeometry(0.28, 0.022, 8, 20));
  rimGeo.rotateY(Math.PI * 0.5);
  for (const sx of [-0.28, 0.28]) {
    const bigWheel = new THREE.Mesh(rimGeo, darkMetal);
    bigWheel.position.set(sx, 0.3, -0.06);
    g.add(bigWheel);

    const arm = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.04, 0.04, 0.38)), darkMetal);
    arm.position.set(sx * 0.9, 0.68, -0.02);
    g.add(arm);

    const handle = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6)), steelMat);
    handle.rotation.x = Math.PI * 0.5;
    handle.position.set(sx * 0.8, 0.98, -0.3);
    g.add(handle);
  }
  return g;
}

/** Detailed Commercial Gym Treadmill */
export function createTreadmill(ctx: PropContext): THREE.Group {
  const g = new THREE.Group();
  const darkMetal = ctx.mats.get('darkPowderMetal');
  const steelMat = ctx.mats.get('brushedSteel');
  const beltMat = ctx.mats.get('rubberGymMat');

  const deck = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(0.88, 0.14, 1.98))), darkMetal);
  deck.position.set(0, 0.12, 0);
  deck.castShadow = true;
  g.add(deck);

  const belt = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.62, 0.02, 1.56)), beltMat);
  belt.position.set(0, 0.2, 0.12);
  g.add(belt);

  for (const sx of [-0.41, 0.41]) {
    const post = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.07, 1.15, 0.1)), darkMetal);
    post.position.set(sx, 0.72, -0.78);
    post.rotation.x = 0.14;
    g.add(post);

    const rail = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8)), steelMat);
    rail.rotation.x = Math.PI * 0.5;
    rail.position.set(sx, 0.98, -0.45);
    g.add(rail);
  }

  const consoleBox = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.86, 0.24, 0.28)), darkMetal);
  consoleBox.position.set(0, 1.24, -0.68);
  consoleBox.rotation.x = -0.45;
  g.add(consoleBox);

  const ledMat = ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const screen = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.56, 0.14)), ledMat);
  screen.position.set(0, 1.32, -0.57);
  screen.rotation.x = -0.45;
  g.add(screen);

  return g;
}

/** Dumbbell Weight Rack with graduated chrome & rubber pairs */
export function createDumbbellRack(ctx: PropContext): THREE.Group {
  const g = new THREE.Group();
  const steelMat = ctx.mats.get('brushedSteel');
  const darkMetal = ctx.mats.get('darkPowderMetal');
  const rubberMat = ctx.mats.get('rubberGymMat');

  for (const sx of [-0.92, 0.92]) {
    const leg = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.08, 0.78, 0.52)), darkMetal);
    leg.position.set(sx, 0.39, 0);
    g.add(leg);
  }
  for (const sy of [0.34, 0.68]) {
    const shelf = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.94, 0.05, 0.34)), darkMetal);
    shelf.position.set(0, sy, sy === 0.34 ? 0.08 : -0.08);
    g.add(shelf);

    for (let i = 0; i < 5; i++) {
      const x = -0.72 + i * 0.36;
      const wRadius = 0.058 + i * 0.008;
      const bar = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 8)), steelMat);
      bar.position.set(x, sy + 0.09, sy === 0.34 ? 0.08 : -0.08);
      bar.rotation.x = Math.PI * 0.5;
      g.add(bar);
      for (const sz of [-0.1, 0.1]) {
        const bell = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(wRadius, wRadius, 0.06, 10)), rubberMat);
        bell.position.set(x, sy + 0.09, (sy === 0.34 ? 0.08 : -0.08) + sz);
        bell.rotation.x = Math.PI * 0.5;
        g.add(bell);
      }
    }
  }
  return g;
}

/** Executive Walnut Desk with pedestals, blotter, laptop, desk phone & contract folder */
export function createExecutiveDesk(ctx: PropContext): THREE.Group {
  const g = new THREE.Group();
  const walnutMat = ctx.mats.get('woodWalnut', { repeat: [2, 1] });
  const leatherMat = ctx.mats.get('creasedLeather');
  const steelMat = ctx.mats.get('brushedSteel');
  const darkMetal = ctx.mats.get('darkPowderMetal');

  const top = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(2.35, 0.08, 1.08))), walnutMat);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  for (const sx of [-0.82, 0.82]) {
    const ped = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(0.56, 0.74, 0.94))), walnutMat);
    ped.position.set(sx, 0.37, 0);
    ped.castShadow = true;
    g.add(ped);
  }
  const modesty = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(1.12, 0.56, 0.05))), walnutMat);
  modesty.position.set(0, 0.46, 0.4);
  g.add(modesty);

  // Leather blotter + laptop + desk phone
  const blotter = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.74, 0.01, 0.44)), leatherMat);
  blotter.position.set(0, 0.825, 0.08);
  g.add(blotter);

  const laptopBase = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.36, 0.015, 0.24)), steelMat);
  laptopBase.position.set(-0.22, 0.835, -0.06);
  laptopBase.rotation.y = 0.25;
  g.add(laptopBase);

  const laptopLid = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.014)), darkMetal);
  laptopLid.position.set(-0.25, 0.94, -0.17);
  laptopLid.rotation.set(-0.25, 0.25, 0);
  g.add(laptopLid);

  const phoneBody = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.2, 0.06, 0.18)), darkMetal);
  phoneBody.position.set(0.68, 0.85, -0.12);
  g.add(phoneBody);

  return g;
}

/** Ergonomic 5-star caster Executive Swivel Chair */
export function createExecutiveChair(ctx: PropContext): THREE.Group {
  const g = new THREE.Group();
  const steelMat = ctx.mats.get('brushedSteel');
  const leatherMat = ctx.mats.get('creasedLeather');

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.05, 0.04, 0.34)), steelMat);
    arm.position.set(Math.sin(a) * 0.16, 0.07, Math.cos(a) * 0.16);
    arm.rotation.y = a;
    g.add(arm);
  }
  const stem = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.032, 0.035, 0.38, 8)), steelMat);
  stem.position.y = 0.26;
  g.add(stem);

  const seat = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.54, 0.09, 0.5)), leatherMat);
  seat.position.y = 0.48;
  g.add(seat);

  const back = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.5, 0.68, 0.09)), leatherMat);
  back.position.set(0, 0.84, -0.22);
  back.rotation.x = -0.12;
  g.add(back);

  for (const sx of [-0.29, 0.29]) {
    const armrest = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.06, 0.04, 0.34)), leatherMat);
    armrest.position.set(sx, 0.68, -0.02);
    g.add(armrest);
  }
  return g;
}

/** Tufted Lounge Sofa */
export function createTuftedSofa(ctx: PropContext, width = 2.2, tint = 0xffffff): THREE.Group {
  const g = new THREE.Group();
  const leatherMat = ctx.mats.get('creasedLeather', { colorTint: tint });
  const woodMat = ctx.mats.get('woodWalnut');

  const base = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(width, 0.22, 0.86))), woodMat);
  base.position.y = 0.15;
  base.castShadow = true;
  g.add(base);

  const cushionW = (width - 0.32) / 3;
  for (let i = -1; i <= 1; i++) {
    const c = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(cushionW - 0.03, 0.16, 0.72))), leatherMat);
    c.position.set(i * cushionW, 0.34, 0.04);
    c.castShadow = true;
    g.add(c);
  }

  const back = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(width - 0.06, 0.56, 0.22))), leatherMat);
  back.position.set(0, 0.64, -0.32);
  back.castShadow = true;
  g.add(back);

  for (const sx of [-width * 0.5 + 0.1, width * 0.5 - 0.1]) {
    const arm = new THREE.Mesh(applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(0.2, 0.44, 0.86))), leatherMat);
    arm.position.set(sx, 0.48, 0);
    g.add(arm);
  }
  return g;
}

/** Broadcast Studio Camera on Tripod + Softbox Lights */
export function createStudioCameraRig(ctx: PropContext): THREE.Group {
  const g = new THREE.Group();
  const darkMetal = ctx.mats.get('darkPowderMetal');
  const steelMat = ctx.mats.get('brushedSteel');

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.018, 0.014, 1.38, 6)), steelMat);
    leg.position.set(Math.sin(a) * 0.26, 0.66, Math.cos(a) * 0.26);
    leg.rotation.set(Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28);
    g.add(leg);
  }

  const body = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.26, 0.24, 0.44)), darkMetal);
  body.position.set(0, 1.42, 0);
  g.add(body);

  const lens = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.085, 0.072, 0.24, 12)), darkMetal);
  lens.rotation.x = Math.PI * 0.5;
  lens.position.set(0, 1.42, 0.32);
  g.add(lens);

  const tallyMat = ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const tally = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.05, 0.03, 0.04)), tallyMat);
  tally.position.set(0, 1.56, 0.16);
  g.add(tally);

  return g;
}

/** Gooseneck LED Streetlight */
export function createStreetLight(ctx: PropContext, height = 5.8): THREE.Group {
  const g = new THREE.Group();
  const darkMetal = ctx.mats.get('darkPowderMetal');
  const steelMat = ctx.mats.get('brushedSteel');

  const plinth = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.35, 10)), darkMetal);
  plinth.position.y = 0.175;
  g.add(plinth);

  const pole = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.065, 0.11, height, 10)), darkMetal);
  pole.position.y = height * 0.5;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 1.35, 8)), steelMat);
  arm.rotation.z = -1.25;
  arm.position.set(0.58, height + 0.15, 0);
  g.add(arm);

  const head = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.46, 0.09, 0.24)), darkMetal);
  head.position.set(1.22, height + 0.32, 0);
  g.add(head);

  const emitterMat = ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
  const emitter = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.38, 0.18)), emitterMat);
  emitter.rotation.x = Math.PI * 0.5;
  emitter.position.set(1.22, height + 0.27, 0);
  g.add(emitter);

  return g;
}

/** Outdoor Bistro Table + Chairs + Parasol Umbrella */
export function createCafeTableSet(ctx: PropContext, umbrellaColor = 0x065f46): THREE.Group {
  const g = new THREE.Group();
  const darkMetal = ctx.mats.get('darkPowderMetal');
  const woodMat = ctx.mats.get('woodOak');
  const fabricMat = ctx.mats.get('wovenFabric', { colorTint: umbrellaColor });

  const ped = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.04, 0.22, 0.74, 10)), darkMetal);
  ped.position.y = 0.37;
  g.add(ped);

  const tableTop = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.04, 16)), woodMat);
  tableTop.position.y = 0.76;
  tableTop.castShadow = true;
  g.add(tableTop);

  // Parasol pole & canopy
  const pPole = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 2.45, 8)), woodMat);
  pPole.position.y = 1.24;
  g.add(pPole);

  const canopy = new THREE.Mesh(ctx.trackGeo(new THREE.ConeGeometry(1.38, 0.42, 8)), fabricMat);
  canopy.position.y = 2.48;
  canopy.castShadow = true;
  g.add(canopy);

  // Two café chairs
  for (const sx of [-0.78, 0.78]) {
    const seat = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12)), woodMat);
    seat.position.set(sx, 0.46, 0);
    g.add(seat);
    const leg = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.025, 0.04, 0.45, 8)), darkMetal);
    leg.position.set(sx, 0.225, 0);
    g.add(leg);
    const back = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.04, 0.42, 0.36)), woodMat);
    back.position.set(sx + (sx < 0 ? -0.18 : 0.18), 0.68, 0);
    g.add(back);
  }

  return g;
}
