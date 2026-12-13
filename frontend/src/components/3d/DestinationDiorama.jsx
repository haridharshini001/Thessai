import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Compass } from "lucide-react";

/**
 * Creates a low-poly tree mesh with trunk and foliage cone
 */
function createPineTree(trunkHeight = 0.4, coneRadius = 0.3, coneHeight = 0.8, color = 0x22c55e) {
  const treeGroup = new THREE.Group();

  // Trunk
  const trunkGeo = new THREE.CylinderGeometry(0.04, 0.06, trunkHeight, 5);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3b, roughness: 0.9 });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = trunkHeight / 2;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  // Foliage cone 1 (bottom)
  const cone1Geo = new THREE.ConeGeometry(coneRadius, coneHeight * 0.6, 5);
  const coneMat = new THREE.MeshStandardMaterial({ color: color, flatShading: true, roughness: 0.7 });
  const cone1 = new THREE.Mesh(cone1Geo, coneMat);
  cone1.position.y = trunkHeight + coneHeight * 0.25;
  cone1.castShadow = true;
  treeGroup.add(cone1);

  // Foliage cone 2 (top)
  const cone2Geo = new THREE.ConeGeometry(coneRadius * 0.75, coneHeight * 0.5, 5);
  const cone2 = new THREE.Mesh(cone2Geo, coneMat);
  cone2.position.y = trunkHeight + coneHeight * 0.55;
  cone2.castShadow = true;
  treeGroup.add(cone2);

  return treeGroup;
}

/**
 * Creates a low-poly puffy cloud
 */
function createCloud() {
  const cloudGroup = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.8,
    transparent: true,
    opacity: 0.88,
    flatShading: true,
  });

  const puff1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), mat);
  cloudGroup.add(puff1);

  const puff2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), mat);
  puff2.position.set(0.22, -0.04, 0.05);
  cloudGroup.add(puff2);

  const puff3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), mat);
  puff3.position.set(-0.2, -0.05, -0.03);
  cloudGroup.add(puff3);

  const puff4 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), mat);
  puff4.position.set(0.08, 0.12, -0.05);
  cloudGroup.add(puff4);

  return cloudGroup;
}

export default function DestinationDiorama({ className = "" }) {
  const mountRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  const isDraggingRef = useRef(false);
  const prevPointerRef = useRef({ x: 0, y: 0 });
  const targetRotationRef = useRef({ x: 0.38, y: 0 });
  const currentRotationRef = useRef({ x: 0.38, y: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let width = container.clientWidth || 320;
    let height = container.clientHeight || 280;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 3.8, 6.2);
    camera.lookAt(0, 0.2, 0);

    // 2. Renderer
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      container.appendChild(renderer.domElement);
    } catch (e) {
      console.warn("WebGL initialization failed:", e);
      return;
    }

    // 3. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.4);
    sunLight.position.set(5, 8, 4);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 20;
    sunLight.shadow.camera.left = -3;
    sunLight.shadow.camera.right = 3;
    sunLight.shadow.camera.top = 3;
    sunLight.shadow.camera.bottom = -3;
    sunLight.shadow.bias = -0.001;
    scene.add(sunLight);

    // Subtle cyan/blue bounce light from bottom for rich atmospheric depth
    const bounceLight = new THREE.DirectionalLight(0x38bdf8, 0.35);
    bounceLight.position.set(-4, -3, -2);
    scene.add(bounceLight);

    // Master Island Pivot
    const dioramaGroup = new THREE.Group();
    scene.add(dioramaGroup);

    // 4. Floating Island Base Structure
    // Island Under-rock / Bedrock (Earthen terracotta stone)
    const baseRockGeo = new THREE.CylinderGeometry(1.8, 0.3, 1.1, 8);
    const baseRockMat = new THREE.MeshStandardMaterial({
      color: 0x47392e,
      flatShading: true,
      roughness: 0.9,
    });
    const baseRock = new THREE.Mesh(baseRockGeo, baseRockMat);
    baseRock.position.y = -0.55;
    baseRock.receiveShadow = true;
    dioramaGroup.add(baseRock);

    // Middle Plateau layer (Sandstone / soil band)
    const middleLayerGeo = new THREE.CylinderGeometry(1.9, 1.8, 0.25, 8);
    const middleLayerMat = new THREE.MeshStandardMaterial({
      color: 0x7c5e43,
      flatShading: true,
      roughness: 0.85,
    });
    const middleLayer = new THREE.Mesh(middleLayerGeo, middleLayerMat);
    middleLayer.position.y = 0.05;
    middleLayer.receiveShadow = true;
    dioramaGroup.add(middleLayer);

    // Grass Top Surface (Vibrant natural emerald green)
    const grassTopGeo = new THREE.CylinderGeometry(1.88, 1.9, 0.2, 8);
    const grassTopMat = new THREE.MeshStandardMaterial({
      color: 0x2e8b57,
      flatShading: true,
      roughness: 0.75,
    });
    const grassTop = new THREE.Mesh(grassTopGeo, grassTopMat);
    grassTop.position.y = 0.25;
    grassTop.receiveShadow = true;
    dioramaGroup.add(grassTop);

    // Coastal Sandy Beach inlet (warm natural sand)
    const sandGeo = new THREE.CylinderGeometry(0.9, 0.85, 0.08, 6);
    const sandMat = new THREE.MeshStandardMaterial({
      color: 0xe2c78a,
      flatShading: true,
      roughness: 0.8,
    });
    const sand = new THREE.Mesh(sandGeo, sandMat);
    sand.position.set(0.75, 0.3, 0.5);
    sand.rotation.y = 0.4;
    dioramaGroup.add(sand);

    // Crystal Water Lagoon / Bay (translucent azure blue)
    const waterGeo = new THREE.CylinderGeometry(0.7, 0.65, 0.06, 6);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(0.95, 0.32, 0.65);
    water.rotation.y = 0.4;
    dioramaGroup.add(water);

    // 5. Mountains (Low-poly granite peaks with snow caps)
    // Main Mountain Peak
    const mtn1Geo = new THREE.ConeGeometry(0.95, 1.45, 5);
    const mtn1Mat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      flatShading: true,
      roughness: 0.85,
    });
    const mtn1 = new THREE.Mesh(mtn1Geo, mtn1Mat);
    mtn1.position.set(-0.65, 0.95, -0.45);
    mtn1.rotation.y = 0.3;
    mtn1.castShadow = true;
    mtn1.receiveShadow = true;
    dioramaGroup.add(mtn1);

    // Snow cap for main peak
    const snow1Geo = new THREE.ConeGeometry(0.38, 0.58, 5);
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      flatShading: true,
      roughness: 0.6,
    });
    const snow1 = new THREE.Mesh(snow1Geo, snowMat);
    snow1.position.set(-0.65, 1.4, -0.45);
    snow1.rotation.y = 0.3;
    snow1.castShadow = true;
    dioramaGroup.add(snow1);

    // Secondary Ridge Peak
    const mtn2Geo = new THREE.ConeGeometry(0.65, 0.95, 5);
    const mtn2 = new THREE.Mesh(mtn2Geo, mtn1Mat);
    mtn2.position.set(-1.15, 0.72, 0.15);
    mtn2.rotation.y = 0.7;
    mtn2.castShadow = true;
    mtn2.receiveShadow = true;
    dioramaGroup.add(mtn2);

    const snow2Geo = new THREE.ConeGeometry(0.24, 0.35, 5);
    const snow2 = new THREE.Mesh(snow2Geo, snowMat);
    snow2.position.set(-1.15, 1.03, 0.15);
    snow2.rotation.y = 0.7;
    snow2.castShadow = true;
    dioramaGroup.add(snow2);

    // 6. Scenic Pathway / Hiking Trail (Winding across the island)
    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.75, 0.36, 0.55),
      new THREE.Vector3(0.4, 0.36, 0.3),
      new THREE.Vector3(0.1, 0.36, 0.2),
      new THREE.Vector3(-0.1, 0.42, -0.05),
      new THREE.Vector3(-0.25, 0.55, -0.2),
    ]);
    const pathGeo = new THREE.TubeGeometry(pathCurve, 20, 0.045, 4, false);
    const pathMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.9,
    });
    const trail = new THREE.Mesh(pathGeo, pathMat);
    trail.receiveShadow = true;
    dioramaGroup.add(trail);

    // 7. Scenic Travel Elements
    // Travel Camper Van
    const camperGroup = new THREE.Group();
    const camperBodyGeo = new THREE.BoxGeometry(0.32, 0.18, 0.18);
    const camperBodyMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
    const camperBody = new THREE.Mesh(camperBodyGeo, camperBodyMat);
    camperBody.castShadow = true;
    camperGroup.add(camperBody);

    const camperRoofGeo = new THREE.BoxGeometry(0.26, 0.08, 0.16);
    const camperRoofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const camperRoof = new THREE.Mesh(camperRoofGeo, camperRoofMat);
    camperRoof.position.y = 0.11;
    camperRoof.castShadow = true;
    camperGroup.add(camperRoof);

    // Wheels
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const wheelGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.03, 6);
    [-0.1, 0.1].forEach((wx) => {
      [-0.09, 0.09].forEach((wz) => {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, -0.08, wz);
        camperGroup.add(wheel);
      });
    });

    camperGroup.position.set(0.15, 0.46, 0.65);
    camperGroup.rotation.y = -0.35;
    dioramaGroup.add(camperGroup);

    // Observation Tower / Lighthouse Landmark
    const towerGroup = new THREE.Group();
    const towerBaseGeo = new THREE.CylinderGeometry(0.12, 0.16, 0.45, 6);
    const towerBaseMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const towerBase = new THREE.Mesh(towerBaseGeo, towerBaseMat);
    towerBase.position.y = 0.225;
    towerBase.castShadow = true;
    towerGroup.add(towerBase);

    // Observation Deck
    const deckGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.05, 6);
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = 0.46;
    deck.castShadow = true;
    towerGroup.add(deck);

    // Warm Lantern / Beacon Light
    const beaconGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.1, 6);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.y = 0.53;
    towerGroup.add(beacon);

    // Roof
    const roofGeo = new THREE.ConeGeometry(0.18, 0.18, 6);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 0.68;
    roof.castShadow = true;
    towerGroup.add(roof);

    towerGroup.position.set(-0.25, 0.35, -0.22);
    dioramaGroup.add(towerGroup);

    // 8. Low-Poly Trees (Natural pine groupings)
    const treePositions = [
      { x: 0.45, z: -0.4, scale: 0.9, color: 0x15803d },
      { x: 0.2, z: -0.65, scale: 1.1, color: 0x166534 },
      { x: 0.65, z: -0.15, scale: 0.8, color: 0x15803d },
      { x: -0.1, z: 0.45, scale: 0.85, color: 0x22c55e },
      { x: -0.5, z: 0.6, scale: 0.75, color: 0x16a34a },
      { x: -1.2, z: -0.45, scale: 0.9, color: 0x166534 },
      { x: 0.0, z: -0.85, scale: 1.0, color: 0x15803d },
    ];

    treePositions.forEach((tp) => {
      const tree = createPineTree(0.3 * tp.scale, 0.25 * tp.scale, 0.65 * tp.scale, tp.color);
      tree.position.set(tp.x, 0.35, tp.z);
      dioramaGroup.add(tree);
    });

    // 9. Floating Location Pin (Above landmark peak)
    const pinGroup = new THREE.Group();
    // Pin head sphere
    const pinSphereGeo = new THREE.SphereGeometry(0.14, 16, 16);
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.3,
      metalness: 0.2,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.2,
    });
    const pinSphere = new THREE.Mesh(pinSphereGeo, pinMat);
    pinSphere.position.y = 0.28;
    pinGroup.add(pinSphere);

    // Pin tip cone
    const pinConeGeo = new THREE.ConeGeometry(0.12, 0.24, 16);
    const pinCone = new THREE.Mesh(pinConeGeo, pinMat);
    pinCone.rotation.x = Math.PI;
    pinCone.position.y = 0.12;
    pinGroup.add(pinCone);

    // White center dot
    const pinDotGeo = new THREE.SphereGeometry(0.06, 12, 12);
    const pinDotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const pinDot = new THREE.Mesh(pinDotGeo, pinDotMat);
    pinDot.position.set(0, 0.28, 0.1);
    pinGroup.add(pinDot);

    // Subtle soft pulse ring around pin
    const pulseRingGeo = new THREE.RingGeometry(0.18, 0.22, 24);
    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = -0.02;
    pinGroup.add(pulseRing);

    pinGroup.position.set(-0.25, 1.45, -0.22);
    dioramaGroup.add(pinGroup);

    // 10. Ambient Drifting Clouds
    const cloud1 = createCloud();
    cloud1.position.set(1.7, 1.2, -0.6);
    cloud1.scale.set(0.9, 0.9, 0.9);
    scene.add(cloud1);

    const cloud2 = createCloud();
    cloud2.position.set(-1.8, 1.5, 0.8);
    cloud2.scale.set(0.75, 0.75, 0.75);
    scene.add(cloud2);

    const cloud3 = createCloud();
    cloud3.position.set(0.2, 1.9, -1.8);
    cloud3.scale.set(0.65, 0.65, 0.65);
    scene.add(cloud3);

    // 11. Mouse / Pointer Drag Rotation with smooth inertia
    const onPointerDown = (e) => {
      isDraggingRef.current = true;
      prevPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - prevPointerRef.current.x;
      const dy = e.clientY - prevPointerRef.current.y;
      prevPointerRef.current = { x: e.clientX, y: e.clientY };

      targetRotationRef.current.y += dx * 0.008;
      targetRotationRef.current.x = Math.max(0.15, Math.min(0.65, targetRotationRef.current.x + dy * 0.005));
    };

    const onPointerUp = () => {
      isDraggingRef.current = false;
    };

    const dom = renderer.domElement;
    dom.style.touchAction = "pan-y"; // allows native page scroll on mobile
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // 12. Animation Loop
    let animId;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        // Slow ambient rotation when not dragging
        if (!isDraggingRef.current) {
          targetRotationRef.current.y += 0.0035;
        }

        // Gentle floating vertical bobbing
        dioramaGroup.position.y = Math.sin(elapsed * 1.3) * 0.06;

        // Pin vertical hover + pulse
        pinGroup.position.y = 1.45 + Math.sin(elapsed * 2.8) * 0.04;
        const pulseScale = 1.0 + Math.sin(elapsed * 3.5) * 0.18;
        pulseRing.scale.set(pulseScale, pulseScale, pulseScale);
        pulseRingMat.opacity = 0.5 - (pulseScale - 1.0) * 0.8;

        // Ambient clouds slow orbital movement
        cloud1.position.x = Math.cos(elapsed * 0.15 + 0.5) * 2.1;
        cloud1.position.z = Math.sin(elapsed * 0.15 + 0.5) * 2.1;

        cloud2.position.x = Math.cos(elapsed * 0.18 + 2.8) * 2.3;
        cloud2.position.z = Math.sin(elapsed * 0.18 + 2.8) * 2.3;

        cloud3.position.x = Math.cos(elapsed * 0.12 + 4.6) * 2.0;
        cloud3.position.z = Math.sin(elapsed * 0.12 + 4.6) * 2.0;
      }

      // Smooth camera/group rotation interpolation (lerp)
      currentRotationRef.current.x += (targetRotationRef.current.x - currentRotationRef.current.x) * 0.08;
      currentRotationRef.current.y += (targetRotationRef.current.y - currentRotationRef.current.y) * 0.08;

      dioramaGroup.rotation.x = currentRotationRef.current.x;
      dioramaGroup.rotation.y = currentRotationRef.current.y;

      renderer.render(scene, camera);
    };

    animate();

    // 13. Responsive Resize Handler
    const handleResize = () => {
      if (!container) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight;
      if (newW && newH) {
        camera.aspect = newW / newH;
        camera.updateProjectionMatrix();
        renderer.setSize(newW, newH);
      }
    };

    window.addEventListener("resize", handleResize);

    // 14. Comprehensive Memory & Resource Cleanup on Unmount
    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);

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
      if (dom && dom.parentNode) {
        dom.parentNode.removeChild(dom);
      }
    };
  }, []);

  return (
    <div
      className={`relative flex items-center justify-center select-none ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 3D WebGL Canvas Container */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing flex items-center justify-center"
        style={{ touchAction: "pan-y" }}
      />

      {/* Subtle Hint Badge appearing on desktop hover */}
      <div
        className={`absolute bottom-0 px-3 py-1 rounded-full bg-slate-900/60 backdrop-blur-md border border-white/20 text-white/80 text-[10px] font-semibold tracking-wider flex items-center gap-1.5 transition-opacity duration-300 pointer-events-none ${
          isHovered ? "opacity-100" : "opacity-0 sm:opacity-40"
        }`}
      >
        <Compass size={12} className="text-cyan-400" />
        <span>Drag to explore destination</span>
      </div>
    </div>
  );
}
