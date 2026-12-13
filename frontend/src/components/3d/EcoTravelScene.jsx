import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Leaf, Wind, Sun, Car } from "lucide-react";

/**
 * Creates a low-poly pine tree
 */
function createPineTree(trunkHeight = 0.35, coneRadius = 0.25, coneHeight = 0.65, color = 0x15803d) {
  const group = new THREE.Group();

  const trunkGeo = new THREE.CylinderGeometry(0.035, 0.05, trunkHeight, 5);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = trunkHeight / 2;
  trunk.castShadow = true;
  group.add(trunk);

  const cone1Geo = new THREE.ConeGeometry(coneRadius, coneHeight * 0.6, 5);
  const foliageMat1 = new THREE.MeshStandardMaterial({ color: color, flatShading: true, roughness: 0.7 });
  const cone1 = new THREE.Mesh(cone1Geo, foliageMat1);
  cone1.position.y = trunkHeight + coneHeight * 0.25;
  cone1.castShadow = true;
  group.add(cone1);

  const cone2Geo = new THREE.ConeGeometry(coneRadius * 0.75, coneHeight * 0.5, 5);
  const foliageMat2 = new THREE.MeshStandardMaterial({ color: 0x22c55e, flatShading: true, roughness: 0.7 });
  const cone2 = new THREE.Mesh(cone2Geo, foliageMat2);
  cone2.position.y = trunkHeight + coneHeight * 0.55;
  cone2.castShadow = true;
  group.add(cone2);

  return group;
}

/**
 * Creates a low-poly leafy deciduous tree
 */
function createDeciduousTree(trunkHeight = 0.4, sphereRadius = 0.35, color = 0x16a34a) {
  const group = new THREE.Group();

  const trunkGeo = new THREE.CylinderGeometry(0.04, 0.06, trunkHeight, 5);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3b, roughness: 0.9 });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = trunkHeight / 2;
  trunk.castShadow = true;
  group.add(trunk);

  const crownGeo = new THREE.DodecahedronGeometry(sphereRadius, 1);
  const crownMat = new THREE.MeshStandardMaterial({ color: color, flatShading: true, roughness: 0.7 });
  const crown = new THREE.Mesh(crownGeo, crownMat);
  crown.position.y = trunkHeight + sphereRadius * 0.8;
  crown.castShadow = true;
  group.add(crown);

  return group;
}

/**
 * Creates a small low-poly shrub/bush
 */
function createBush(radius = 0.15, color = 0x4ade80) {
  const geo = new THREE.DodecahedronGeometry(radius, 0);
  const mat = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Creates a low-poly modern Electric Vehicle
 */
function createElectricVehicle() {
  const car = new THREE.Group();

  // Car chassis/lower body (sleek teal/emerald modern EV)
  const bodyGeo = new THREE.BoxGeometry(0.85, 0.22, 0.44);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488, // Emerald teal
    roughness: 0.3,
    metalness: 0.2,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.18;
  body.castShadow = true;
  car.add(body);

  // Cabin / Glass roof (white & tinted glass)
  const cabinGeo = new THREE.BoxGeometry(0.48, 0.18, 0.38);
  const cabinMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.1,
    metalness: 0.8,
  });
  const cabin = new THREE.Mesh(cabinGeo, cabinMat);
  cabin.position.set(-0.06, 0.35, 0);
  cabin.castShadow = true;
  car.add(cabin);

  // Roof cap
  const roofGeo = new THREE.BoxGeometry(0.46, 0.04, 0.36);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(-0.06, 0.45, 0);
  car.add(roof);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 });

  const wheelPositions = [
    [0.26, 0.1, 0.22],
    [0.26, 0.1, -0.22],
    [-0.26, 0.1, 0.22],
    [-0.26, 0.1, -0.22],
  ];

  wheelPositions.forEach((pos) => {
    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, wheelMat);
    tire.castShadow = true;
    wheelGroup.add(tire);

    const rimGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.075, 8);
    rimGeo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wheelGroup.add(rim);

    wheelGroup.position.set(pos[0], pos[1], pos[2]);
    car.add(wheelGroup);
  });

  // Headlights (cyan LED)
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const hlGeo = new THREE.BoxGeometry(0.03, 0.05, 0.09);
  const hlLeft = new THREE.Mesh(hlGeo, headlightMat);
  hlLeft.position.set(0.43, 0.2, 0.14);
  car.add(hlLeft);

  const hlRight = new THREE.Mesh(hlGeo, headlightMat);
  hlRight.position.set(0.43, 0.2, -0.14);
  car.add(hlRight);

  // Taillights (ruby red strip)
  const tailGeo = new THREE.BoxGeometry(0.03, 0.04, 0.36);
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const taillight = new THREE.Mesh(tailGeo, tailMat);
  taillight.position.set(-0.43, 0.2, 0);
  car.add(taillight);

  return car;
}

/**
 * Creates an eco-wind turbine with a rotating rotor group
 */
function createWindTurbine() {
  const turbineGroup = new THREE.Group();

  // Tower (tapered cylinder)
  const towerGeo = new THREE.CylinderGeometry(0.035, 0.07, 1.8, 8);
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.4,
    metalness: 0.1,
  });
  const tower = new THREE.Mesh(towerGeo, towerMat);
  tower.position.y = 0.9;
  tower.castShadow = true;
  turbineGroup.add(tower);

  // Nacelle (generator housing at top)
  const nacelleGeo = new THREE.BoxGeometry(0.18, 0.1, 0.1);
  const nacelleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 });
  const nacelle = new THREE.Mesh(nacelleGeo, nacelleMat);
  nacelle.position.set(0.02, 1.8, 0);
  nacelle.castShadow = true;
  turbineGroup.add(nacelle);

  // Rotor Group (hub + 3 blades) - will be animated
  const rotorGroup = new THREE.Group();
  rotorGroup.position.set(0.11, 1.8, 0);

  // Hub nose cone
  const hubGeo = new THREE.ConeGeometry(0.05, 0.09, 8);
  hubGeo.rotateZ(-Math.PI / 2);
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const hub = new THREE.Mesh(hubGeo, hubMat);
  rotorGroup.add(hub);

  // 3 Aerodynamic blades
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const bladeGeo = new THREE.BoxGeometry(0.02, 0.72, 0.07);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = 0.36;
    blade.castShadow = true;

    const bladePivot = new THREE.Group();
    bladePivot.rotation.x = angle;
    bladePivot.add(blade);
    rotorGroup.add(bladePivot);
  }

  turbineGroup.add(rotorGroup);

  return { turbineGroup, rotorGroup };
}

/**
 * Creates a tilted solar panel array
 */
function createSolarArray() {
  const group = new THREE.Group();

  const strutMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.4 });
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.7,
    roughness: 0.2,
  });
  const borderMat = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, roughness: 0.5 });

  // 2 tilted solar panels side-by-side
  [-0.22, 0.22].forEach((xOffset) => {
    const panelUnit = new THREE.Group();
    panelUnit.position.x = xOffset;

    // Support legs
    const leg1Geo = new THREE.CylinderGeometry(0.015, 0.015, 0.2, 5);
    const leg1 = new THREE.Mesh(leg1Geo, strutMat);
    leg1.position.set(0, 0.1, -0.1);
    panelUnit.add(leg1);

    const leg2Geo = new THREE.CylinderGeometry(0.015, 0.015, 0.35, 5);
    const leg2 = new THREE.Mesh(leg2Geo, strutMat);
    leg2.position.set(0, 0.175, 0.1);
    panelUnit.add(leg2);

    // Frame
    const frameGeo = new THREE.BoxGeometry(0.36, 0.02, 0.46);
    const frame = new THREE.Mesh(frameGeo, borderMat);
    frame.position.set(0, 0.28, 0);
    frame.rotation.x = 0.45;
    frame.castShadow = true;
    panelUnit.add(frame);

    // Dark photovoltaic cell surface
    const cellGeo = new THREE.PlaneGeometry(0.33, 0.43);
    const cell = new THREE.Mesh(cellGeo, panelMat);
    cell.position.set(0, 0.292, 0);
    cell.rotation.x = -Math.PI / 2 + 0.45;
    panelUnit.add(cell);

    group.add(panelUnit);
  });

  return group;
}

/**
 * Creates a low-poly floating cloud
 */
function createCloud() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.8,
    transparent: true,
    opacity: 0.85,
    flatShading: true,
  });

  const puff1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), mat);
  group.add(puff1);

  const puff2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), mat);
  puff2.position.set(0.18, -0.03, 0.04);
  group.add(puff2);

  const puff3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 1), mat);
  puff3.position.set(-0.16, -0.04, -0.03);
  group.add(puff3);

  return group;
}

/**
 * Creates a floating eco marker (leaf/globe badge)
 */
function createEcoMarker() {
  const markerGroup = new THREE.Group();

  // Floating leaf emblem
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, -0.2);
  leafShape.bezierCurveTo(0.15, -0.1, 0.22, 0.15, 0, 0.3);
  leafShape.bezierCurveTo(-0.22, 0.15, -0.15, -0.1, 0, -0.2);

  const extrudeSettings = { depth: 0.05, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.02, bevelThickness: 0.02 };
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, extrudeSettings);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.1,
  });
  const leafMesh = new THREE.Mesh(leafGeo, leafMat);
  leafMesh.scale.set(0.7, 0.7, 0.7);
  leafMesh.castShadow = true;
  markerGroup.add(leafMesh);

  // Soft halo ring
  const ringGeo = new THREE.RingGeometry(0.26, 0.3, 24);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  markerGroup.add(ring);

  return { markerGroup, ring };
}

export default function EcoTravelScene() {
  const containerRef = useRef(null);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [isInteracting, setIsInteracting] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Check WebGL support
    try {
      const testCanvas = document.createElement("canvas");
      const gl = testCanvas.getContext("webgl") || testCanvas.getContext("experimental-webgl");
      if (!gl) {
        setHasWebGL(false);
        return;
      }
    } catch (e) {
      setHasWebGL(false);
      return;
    }

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 340;

    // Scene setup
    const scene = new THREE.Scene();

    // Camera setup
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 3.2, 5.2);
    camera.lookAt(0, 0.4, 0);

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xf8fafc, 0.85);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xdcfce7, 0xe2e8f0, 0.5);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
    dirLight.position.set(4, 7, 3);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 15;
    dirLight.shadow.camera.left = -3;
    dirLight.shadow.camera.right = 3;
    dirLight.shadow.camera.top = 3;
    dirLight.shadow.camera.bottom = -3;
    dirLight.shadow.bias = -0.001;
    scene.add(dirLight);

    // Subtle soft fill light
    const fillLight = new THREE.DirectionalLight(0xccfbf1, 0.4);
    fillLight.position.set(-3, 3, -2);
    scene.add(fillLight);

    // ==========================================
    // MAIN FLOATING ECO-ISLAND ROOT GROUP
    // ==========================================
    const islandRoot = new THREE.Group();
    scene.add(islandRoot);

    // 1. Bedrock base (floating layered cylinder)
    const baseGeo = new THREE.CylinderGeometry(2.35, 1.5, 0.9, 32);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x47392e,
      roughness: 0.9,
      flatShading: true,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.45;
    baseMesh.receiveShadow = true;
    islandRoot.add(baseMesh);

    // 2. Fertile soil sub-layer
    const soilGeo = new THREE.CylinderGeometry(2.38, 2.34, 0.22, 32);
    const soilMat = new THREE.MeshStandardMaterial({
      color: 0x71503c,
      roughness: 0.95,
      flatShading: true,
    });
    const soilMesh = new THREE.Mesh(soilGeo, soilMat);
    soilMesh.position.y = 0.05;
    soilMesh.receiveShadow = true;
    islandRoot.add(soilMesh);

    // 3. Lush Top Grass / Lawn
    const grassGeo = new THREE.CylinderGeometry(2.4, 2.38, 0.16, 32);
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e, // Emerald garden green
      roughness: 0.75,
      flatShading: true,
    });
    const grassMesh = new THREE.Mesh(grassGeo, grassMat);
    grassMesh.position.y = 0.2;
    grassMesh.receiveShadow = true;
    islandRoot.add(grassMesh);

    // Subtle gentle grassy hillocks on top
    const hill1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, flatShading: true, roughness: 0.8 })
    );
    hill1.position.set(-0.9, 0.25, -0.6);
    hill1.scale.set(1.2, 0.45, 1.1);
    hill1.receiveShadow = true;
    islandRoot.add(hill1);

    const hill2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, flatShading: true, roughness: 0.75 })
    );
    hill2.position.set(0.8, 0.25, -0.7);
    hill2.scale.set(1, 0.35, 0.9);
    hill2.receiveShadow = true;
    islandRoot.add(hill2);

    // 4. Paved curved travel path / road
    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.8, 0.29, 0.4),
      new THREE.Vector3(-1.1, 0.29, 1.2),
      new THREE.Vector3(0.0, 0.29, 1.45),
      new THREE.Vector3(1.1, 0.29, 1.15),
      new THREE.Vector3(1.7, 0.29, 0.2),
    ]);
    const pathGeo = new THREE.TubeGeometry(pathCurve, 28, 0.18, 8, false);
    const pathMat = new THREE.MeshStandardMaterial({
      color: 0x64748b, // Clean asphalt
      roughness: 0.85,
    });
    const roadMesh = new THREE.Mesh(pathGeo, pathMat);
    roadMesh.scale.set(1, 0.25, 1);
    roadMesh.position.y = 0.24;
    roadMesh.receiveShadow = true;
    islandRoot.add(roadMesh);

    // Subtle road dashed center markers
    const centerPoints = pathCurve.getPoints(12);
    centerPoints.forEach((pt, i) => {
      if (i % 2 === 0) {
        const markGeo = new THREE.BoxGeometry(0.08, 0.01, 0.03);
        const markMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
        const mark = new THREE.Mesh(markGeo, markMat);
        mark.position.set(pt.x, 0.295, pt.z);
        islandRoot.add(mark);
      }
    });

    // 5. Electric Vehicle (EV)
    const ev = createElectricVehicle();
    ev.scale.set(0.7, 0.7, 0.7);
    ev.position.set(0.2, 0.28, 1.35);
    ev.rotation.y = -Math.PI / 1.75;
    islandRoot.add(ev);

    // 6. Wind Turbine
    const { turbineGroup, rotorGroup } = createWindTurbine();
    turbineGroup.position.set(-1.1, 0.35, -0.6);
    turbineGroup.scale.set(0.95, 0.95, 0.95);
    islandRoot.add(turbineGroup);

    // Second smaller background turbine for depth
    const turbine2 = createWindTurbine();
    turbine2.turbineGroup.position.set(-1.6, 0.3, -0.2);
    turbine2.turbineGroup.scale.set(0.68, 0.68, 0.68);
    islandRoot.add(turbine2.turbineGroup);

    // 7. Solar Panel Array
    const solar = createSolarArray();
    solar.position.set(0.85, 0.28, -0.4);
    solar.scale.set(0.9, 0.9, 0.9);
    solar.rotation.y = -Math.PI / 6;
    islandRoot.add(solar);

    // 8. Trees & Vegetation
    const trees = [
      createPineTree(0.35, 0.26, 0.7, 0x15803d),
      createPineTree(0.3, 0.22, 0.55, 0x16a34a),
      createPineTree(0.28, 0.2, 0.5, 0x15803d),
      createDeciduousTree(0.38, 0.3, 0x22c55e),
      createDeciduousTree(0.32, 0.26, 0x16a34a),
      createDeciduousTree(0.35, 0.28, 0x10b981),
    ];

    const treePositions = [
      [-0.45, 0.28, -1.2, 1],
      [-0.1, 0.28, -1.4, 0.85],
      [-0.7, 0.28, -1.3, 0.75],
      [1.4, 0.28, -0.9, 0.9],
      [1.2, 0.28, 0.5, 0.8],
      [-1.4, 0.28, 0.7, 0.75],
    ];

    treePositions.forEach((pos, idx) => {
      if (trees[idx]) {
        trees[idx].position.set(pos[0], pos[1], pos[2]);
        trees[idx].scale.set(pos[3], pos[3], pos[3]);
        islandRoot.add(trees[idx]);
      }
    });

    // Small bushes along borders
    const bushes = [
      [-0.9, 0.28, 0.8, 0.12],
      [-0.3, 0.28, 1.1, 0.1],
      [0.9, 0.28, 1.0, 0.12],
      [1.4, 0.28, 0.1, 0.11],
      [0.3, 0.28, -0.8, 0.13],
    ];
    bushes.forEach(([bx, by, bz, br]) => {
      const bush = createBush(br, 0x4ade80);
      bush.position.set(bx, by, bz);
      islandRoot.add(bush);
    });

    // 9. Floating Eco Marker (Emblem hovering above)
    const { markerGroup, ring } = createEcoMarker();
    markerGroup.position.set(0, 1.65, 0);
    islandRoot.add(markerGroup);

    // 10. Ambient Clouds drifting around
    const clouds = [
      { mesh: createCloud(), speed: 0.005, radius: 2.8, angle: 0, height: 1.8, scale: 0.9 },
      { mesh: createCloud(), speed: 0.004, radius: 3.1, angle: Math.PI * 0.75, height: 2.1, scale: 0.75 },
      { mesh: createCloud(), speed: 0.006, radius: 2.6, angle: Math.PI * 1.5, height: 1.5, scale: 0.65 },
    ];

    clouds.forEach((c) => {
      c.mesh.scale.set(c.scale, c.scale, c.scale);
      scene.add(c.mesh);
    });

    // ==========================================
    // INTERACTION & ANIMATION CONTROLS
    // ==========================================
    let isDragging = false;
    let previousMouseX = 0;
    let rotationVelocity = 0;
    let targetRotationY = 0;
    let currentRotationY = 0;
    const baseRotationSpeed = 0.003;

    // Check prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const handlePointerDown = (e) => {
      isDragging = true;
      setIsInteracting(true);
      previousMouseX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
      rotationVelocity = 0;
    };

    const handlePointerMove = (e) => {
      if (!isDragging) return;
      const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
      const deltaX = clientX - previousMouseX;
      previousMouseX = clientX;
      rotationVelocity = deltaX * 0.008;
      targetRotationY += rotationVelocity;
    };

    const handlePointerUp = () => {
      isDragging = false;
      setIsInteracting(false);
    };

    const dom = renderer.domElement;
    dom.style.touchAction = "pan-y";
    dom.style.cursor = "grab";

    dom.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("mousemove", handlePointerMove);
    window.addEventListener("mouseup", handlePointerUp);

    dom.addEventListener("touchstart", handlePointerDown, { passive: true });
    window.addEventListener("touchmove", handlePointerMove, { passive: true });
    window.addEventListener("touchend", handlePointerUp);

    // Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width: newW, height: newH } = entries[0].contentRect;
      if (newW > 0 && newH > 0) {
        camera.aspect = newW / newH;
        camera.updateProjectionMatrix();
        renderer.setSize(newW, newH);
      }
    });
    resizeObserver.observe(container);

    // Animation Loop
    let animationFrameId;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        // Spin wind turbine blades
        if (rotorGroup) {
          rotorGroup.rotation.x += 0.025;
        }
        if (turbine2.rotorGroup) {
          turbine2.rotorGroup.rotation.x += 0.022;
        }

        // Eco Marker gentle bobbing & pulse
        if (markerGroup) {
          markerGroup.position.y = 1.65 + Math.sin(elapsed * 2.2) * 0.08;
          markerGroup.rotation.y = elapsed * 0.8;
          if (ring) {
            const scale = 1 + Math.sin(elapsed * 3) * 0.06;
            ring.scale.set(scale, scale, 1);
          }
        }

        // Drifting clouds
        clouds.forEach((c) => {
          c.angle += c.speed * delta * 20;
          c.mesh.position.x = Math.cos(c.angle) * c.radius;
          c.mesh.position.z = Math.sin(c.angle) * c.radius;
          c.mesh.position.y = c.height + Math.sin(elapsed * 0.8 + c.angle) * 0.08;
          c.mesh.lookAt(0, c.height, 0);
        });

        // Gentle island floating bob
        islandRoot.position.y = Math.sin(elapsed * 1.2) * 0.04;

        // Auto-rotation when not dragging
        if (!isDragging) {
          rotationVelocity *= 0.92;
          targetRotationY += baseRotationSpeed + rotationVelocity;
        }

        // Smooth damping interpolation
        currentRotationY += (targetRotationY - currentRotationY) * 0.1;
        islandRoot.rotation.y = currentRotationY;
      }

      renderer.render(scene, camera);
    };

    animate();

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();

      dom.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("mouseup", handlePointerUp);

      dom.removeEventListener("touchstart", handlePointerDown);
      window.removeEventListener("touchmove", handlePointerMove);
      window.removeEventListener("touchend", handlePointerUp);

      if (container.contains(dom)) {
        container.removeChild(dom);
      }

      // Traverse and dispose geometries and materials
      scene.traverse((obj) => {
        if (obj.isMesh) {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material.dispose();
            }
          }
        }
      });

      renderer.dispose();
    };
  }, []);

  if (!hasWebGL) {
    return (
      <div className="w-full h-full min-h-[300px] flex flex-col items-center justify-center rounded-2xl bg-emerald-50/60 border border-emerald-100 p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3 shadow-inner">
          <Leaf className="w-8 h-8 animate-pulse" />
        </div>
        <h4 className="font-semibold text-slate-800 text-sm">Sustainable Travel Visual</h4>
        <p className="text-xs text-slate-500 mt-1 max-w-xs">
          Clean energy, electric transit, and green routing working together for lower carbon footprint.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[320px] sm:h-[360px] md:h-[390px] lg:h-[410px] flex items-center justify-center select-none group">
      {/* 3D Canvas Mount */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing transition-transform duration-300"
        title="Interactive 3D Eco Travel Model — Click and drag to rotate"
      />

      {/* Subtle Floating Interactive Badges / Hints */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 pointer-events-none flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 backdrop-blur-md border border-emerald-100/80 shadow-sm text-[11px] font-medium text-emerald-800 transition-opacity duration-300 opacity-80 group-hover:opacity-100">
        <Leaf className="w-3 h-3 text-emerald-600" />
        <span>Drag to rotate 3D eco scene</span>
      </div>

      {/* Floating mini features pill */}
      <div className="absolute top-2 right-2 pointer-events-none hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/70 backdrop-blur-md border border-emerald-100/60 shadow-xs text-[10px] text-slate-600">
        <span className="flex items-center gap-1 font-medium text-emerald-700">
          <Wind className="w-3 h-3 text-teal-500" /> Clean Energy
        </span>
        <span className="text-slate-300">•</span>
        <span className="flex items-center gap-1 font-medium text-emerald-700">
          <Car className="w-3 h-3 text-emerald-500" /> Zero Emission EV
        </span>
      </div>
    </div>
  );
}
