import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Plane, Sparkles, Globe } from "lucide-react";

/**
 * Converts Latitude and Longitude to 3D Cartesian coordinates on a sphere.
 */
function latLngToVector3(lat, lng, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * High-detail procedural realistic Earth canvas fallback.
 * Renders immediately so there is never an untextured or blank frame,
 * accurately depicting ocean depths, natural landmasses, deserts, and polar ice.
 */
function createRealisticEarthCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  // Deep oceanic natural blue gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  oceanGrad.addColorStop(0, "#0c2b4c");
  oceanGrad.addColorStop(0.2, "#0f3b68");
  oceanGrad.addColorStop(0.5, "#15487a");
  oceanGrad.addColorStop(0.8, "#0f3b68");
  oceanGrad.addColorStop(1, "#0c2b4c");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Recognizable continental landmass shapes
  const landmasses = [
    // North America & Greenland
    { x: 420, y: 300, rx: 220, ry: 120, fill: "#355e32", desert: "#4e7037" },
    { x: 340, y: 220, rx: 140, ry: 80, fill: "#446e38", desert: "#5c7d42" },
    { x: 560, y: 150, rx: 70, ry: 50, fill: "#e8f4f8", desert: "#ffffff" }, // Greenland
    // South America
    { x: 670, y: 640, rx: 110, ry: 190, fill: "#265426", desert: "#3b6a35" },
    // Europe
    { x: 1060, y: 270, rx: 120, ry: 80, fill: "#466b32", desert: "#5f7f45" },
    // Africa
    { x: 1080, y: 540, rx: 150, ry: 170, fill: "#3d612e", desert: "#8f703a" },
    { x: 1060, y: 420, rx: 135, ry: 65, fill: "#a0834c", desert: "#bfa05d" }, // Sahara
    // Asia
    { x: 1420, y: 310, rx: 260, ry: 155, fill: "#446938", desert: "#687c48" },
    { x: 1320, y: 360, rx: 90, ry: 60, fill: "#9e814d", desert: "#b3965d" }, // Middle East
    { x: 1380, y: 480, rx: 100, ry: 90, fill: "#335e2e", desert: "#46723b" }, // India
    // Australia
    { x: 1680, y: 700, rx: 125, ry: 90, fill: "#8f673a", desert: "#aa7f4e" },
    // Antarctica (South Pole)
    { x: 1024, y: 980, rx: 980, ry: 55, fill: "#f5fbff", desert: "#ffffff" },
    // Arctic (North Pole)
    { x: 1024, y: 35, rx: 950, ry: 40, fill: "#f5fbff", desert: "#ffffff" }
  ];

  landmasses.forEach((lm) => {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(lm.x, lm.y, lm.rx, lm.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = lm.fill;
    ctx.fill();

    // Secondary biome variation
    ctx.beginPath();
    ctx.ellipse(lm.x + 8, lm.y + 4, lm.rx * 0.7, lm.ry * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = lm.desert;
    ctx.fill();
    ctx.restore();
  });

  // Mountain & vegetation noise
  for (let i = 0; i < 2800; i++) {
    const px = Math.random() * canvas.width;
    const py = Math.random() * canvas.height;
    const onLand = landmasses.some((lm) => {
      const dx = (px - lm.x) / lm.rx;
      const dy = (py - lm.y) / lm.ry;
      return dx * dx + dy * dy <= 1;
    });

    if (onLand) {
      ctx.fillStyle = Math.random() > 0.65 ? "#9e844a" : "#2d5225";
      ctx.globalAlpha = Math.random() * 0.5 + 0.3;
      ctx.fillRect(px, py, Math.random() * 3 + 1, Math.random() * 3 + 1);
    }
  }

  // Polar ice caps
  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.95;
  ctx.fillRect(0, 0, canvas.width, 30);
  ctx.fillRect(0, canvas.height - 45, canvas.width, 45);

  ctx.globalAlpha = 1.0;
  return new THREE.CanvasTexture(canvas);
}

/**
 * Natural cloud layer fallback canvas.
 */
function createRealisticCloudsCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 700; i++) {
    const x = Math.random() * canvas.width;
    const y = 60 + Math.random() * (canvas.height - 120);
    const rad = Math.random() * 40 + 12;

    const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.40)");
    grad.addColorStop(0.5, "rgba(255, 255, 255, 0.18)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  return new THREE.CanvasTexture(canvas);
}

/**
 * Stylized miniature airplane mesh.
 */
function createMiniAirplane() {
  const planeGroup = new THREE.Group();

  // Fuselage (Sleek white aerodynamic body)
  const fuselageGeo = new THREE.ConeGeometry(0.042, 0.2, 10);
  fuselageGeo.rotateX(Math.PI / 2);
  const fuselageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.7
  });
  const fuselage = new THREE.Mesh(fuselageGeo, fuselageMat);
  planeGroup.add(fuselage);

  // Wings (Swept airplane wings)
  const wingGeo = new THREE.BoxGeometry(0.28, 0.007, 0.065);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.3,
    metalness: 0.5
  });
  const wings = new THREE.Mesh(wingGeo, wingMat);
  wings.position.set(0, 0, -0.015);
  planeGroup.add(wings);

  // Tail fin
  const tailGeo = new THREE.BoxGeometry(0.01, 0.055, 0.045);
  const tail = new THREE.Mesh(tailGeo, wingMat);
  tail.position.set(0, 0.03, -0.08);
  planeGroup.add(tail);

  // Subtle wingtip navigation light
  const beaconGeo = new THREE.SphereGeometry(0.012, 8, 8);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const beacon = new THREE.Mesh(beaconGeo, beaconMat);
  beacon.position.set(0, 0.01, 0.085);
  planeGroup.add(beacon);

  return planeGroup;
}

export default function TravelGlobe() {
  const mountRef = useRef(null);
  const mouseRef = useRef({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    isDragging: false,
    prevMouseX: 0,
    prevMouseY: 0
  });

  const [activeRouteTag] = useState({
    origin: "Paris (CDG)",
    destination: "Tokyo (HND)",
    duration: "11h 45m",
    co2Savings: "-34% CO₂"
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    const width = container.clientWidth || 440;
    const height = container.clientHeight || 440;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.7);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // 2. Earth Pivot Group with authentic 23.44° axial tilt and forward elevation
    // Elevation (rotation.x = 0.32) tilts the northern hemisphere towards the camera,
    // ensuring the North Pole and continents are prominently visible and unshadowed.
    const earthPivot = new THREE.Group();
    earthPivot.rotation.z = -23.44 * (Math.PI / 180);
    earthPivot.rotation.x = 0.32;
    scene.add(earthPivot);

    // 3. Realistic Earth Sphere (NASA Blue Marble Texture + Specular Reflection)
    const globeRadius = 1.95;
    const earthGeo = new THREE.SphereGeometry(globeRadius, 64, 64);

    const initialEarthTex = createRealisticEarthCanvas();
    const earthMat = new THREE.MeshPhongMaterial({
      map: initialEarthTex,
      specular: new THREE.Color(0x1e293b),
      shininess: 12,
      emissive: new THREE.Color(0x000000) // Pure deep space darks without artificial blue glow
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthPivot.add(earthMesh);

    // Progressive texture loading: local high-resolution NASA satellite textures
    const publicUrl = process.env.PUBLIC_URL || "";
    const textureLoader = new THREE.TextureLoader();

    // A. Day Surface Texture (NASA Blue Marble)
    const dayMapUrl = `${publicUrl}/earth/earth_day_2048.jpg`;
    textureLoader.load(
      dayMapUrl,
      (satelliteTex) => {
        satelliteTex.colorSpace = THREE.SRGBColorSpace;
        earthMat.map = satelliteTex;
        earthMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Fallback to CDN if local path is unavailable
        textureLoader.load(
          "https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg",
          (cdnTex) => {
            cdnTex.colorSpace = THREE.SRGBColorSpace;
            earthMat.map = cdnTex;
            earthMat.needsUpdate = true;
          }
        );
      }
    );

    // B. Specular Texture (Realistic ocean gloss reflection, matte landmasses)
    const specularMapUrl = `${publicUrl}/earth/earth_specular_2048.jpg`;
    textureLoader.load(
      specularMapUrl,
      (specularTex) => {
        earthMat.specularMap = specularTex;
        earthMat.specular = new THREE.Color(0x384252);
        earthMat.needsUpdate = true;
      },
      undefined,
      () => {
        textureLoader.load(
          "https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_specular_2048.jpg",
          (cdnSpec) => {
            earthMat.specularMap = cdnSpec;
            earthMat.specular = new THREE.Color(0x384252);
            earthMat.needsUpdate = true;
          }
        );
      }
    );

    // C. Normal / Bump Map (Natural continental relief)
    const normalMapUrl = `${publicUrl}/earth/earth_normal_2048.jpg`;
    textureLoader.load(
      normalMapUrl,
      (normalTex) => {
        earthMat.normalMap = normalTex;
        earthMat.normalScale = new THREE.Vector2(0.5, 0.5);
        earthMat.needsUpdate = true;
      },
      undefined,
      () => {}
    );

    // 4. Natural Drifting Clouds Layer
    const cloudsGeo = new THREE.SphereGeometry(globeRadius * 1.008, 48, 48);
    const cloudsInitialTex = createRealisticCloudsCanvas();
    const cloudsMat = new THREE.MeshLambertMaterial({
      map: cloudsInitialTex,
      transparent: true,
      opacity: 0.38,
      blending: THREE.NormalBlending,
      depthWrite: false
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    earthPivot.add(cloudsMesh);

    // Load satellite cloud imagery
    const cloudsUrl = `${publicUrl}/earth/earth_clouds_1024.png`;
    textureLoader.load(
      cloudsUrl,
      (onlineCloudTex) => {
        onlineCloudTex.colorSpace = THREE.SRGBColorSpace;
        cloudsMat.map = onlineCloudTex;
        cloudsMat.needsUpdate = true;
      },
      undefined,
      () => {
        textureLoader.load(
          "https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png",
          (cdnClouds) => {
            cdnClouds.colorSpace = THREE.SRGBColorSpace;
            cloudsMat.map = cdnClouds;
            cloudsMat.needsUpdate = true;
          }
        );
      }
    );

    // 5. Ultra-Thin Realistic Atmospheric Horizon Limb (Rayleigh Edge Scattering only)
    // Uses a Fresnel shader so it has ZERO opacity in front and on the North Pole,
    // only producing a thin, natural atmospheric blue rim along the silhouette horizon.
    const atmosphereGeo = new THREE.SphereGeometry(globeRadius * 1.016, 48, 48);
    const atmosphereMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vec3 viewDir = normalize(-vPosition);
          float fresnel = 1.0 - max(0.0, dot(viewDir, vNormal));
          // Sharp exponential falloff: strictly restricted to the horizon limb
          float rim = pow(fresnel, 4.5);
          gl_FragColor = vec4(0.42, 0.72, 1.0, rim * 0.38);
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false
    });
    const atmosphereMesh = new THREE.Mesh(atmosphereGeo, atmosphereMat);
    scene.add(atmosphereMesh);

    // 6. Destination Markers (Paris, Tokyo, New York, Mumbai)
    const destinations = [
      { name: "Paris", lat: 48.85, lng: 2.35 },
      { name: "Tokyo", lat: 35.67, lng: 139.65 },
      { name: "New York", lat: 40.71, lng: -74.0 },
      { name: "Mumbai", lat: 19.07, lng: 72.87 }
    ];

    const markerRings = [];
    destinations.forEach((dest) => {
      const pos = latLngToVector3(dest.lat, dest.lng, globeRadius + 0.02);

      // Core pin point
      const pinGeo = new THREE.SphereGeometry(0.032, 12, 12);
      const pinMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const pinMesh = new THREE.Mesh(pinGeo, pinMat);
      pinMesh.position.copy(pos);
      earthPivot.add(pinMesh);

      // Soft animated pulsing radar ring
      const ringGeo = new THREE.RingGeometry(0.038, 0.065, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.copy(pos.clone().multiplyScalar(1.002));
      ringMesh.lookAt(new THREE.Vector3(0, 0, 0));
      earthPivot.add(ringMesh);

      markerRings.push({ mesh: ringMesh });
    });

    // 7. 3D Flight Trajectories
    function createCurvedTrajectory(p1, p2, altitudeRatio = 1.35) {
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const midElevated = mid.normalize().multiplyScalar(globeRadius * altitudeRatio);
      return new THREE.QuadraticBezierCurve3(p1, midElevated, p2);
    }

    const pParis = latLngToVector3(48.85, 2.35, globeRadius + 0.025);
    const pTokyo = latLngToVector3(35.67, 139.65, globeRadius + 0.025);
    const pNY = latLngToVector3(40.71, -74.0, globeRadius + 0.025);

    const primaryCurve = createCurvedTrajectory(pParis, pTokyo, 1.38);
    const secondaryCurve = createCurvedTrajectory(pTokyo, pNY, 1.32);

    // Primary animated route path
    const routePointsCount = 140;
    const routePoints = primaryCurve.getPoints(routePointsCount);
    const routePositions = new Float32Array(routePointsCount * 3);
    for (let i = 0; i < routePoints.length; i++) {
      routePositions[i * 3] = routePoints[i].x;
      routePositions[i * 3 + 1] = routePoints[i].y;
      routePositions[i * 3 + 2] = routePoints[i].z;
    }

    const routeGeo = new THREE.BufferGeometry();
    routeGeo.setAttribute("position", new THREE.BufferAttribute(routePositions, 3));
    routeGeo.setDrawRange(0, 0);

    const routeMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      linewidth: 2,
      transparent: true,
      opacity: 0.9
    });
    const routeLine = new THREE.Line(routeGeo, routeMat);
    earthPivot.add(routeLine);

    // Secondary dashed route path
    const secPoints = secondaryCurve.getPoints(80);
    const secGeo = new THREE.BufferGeometry().setFromPoints(secPoints);
    const secMat = new THREE.LineDashedMaterial({
      color: 0x7dd3fc,
      dashSize: 0.1,
      gapSize: 0.05,
      transparent: true,
      opacity: 0.45
    });
    const secLine = new THREE.Line(secGeo, secMat);
    secLine.computeLineDistances();
    earthPivot.add(secLine);

    // 8. Miniature Travel Airplane
    const airplane = createMiniAirplane();
    earthPivot.add(airplane);

    // 9. Natural Space Lighting (Sunlight + Ambient)
    // Sunlight positioned to directly illuminate the northern hemisphere and visible continents
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 2.3);
    sunLight.position.set(6, 4, 5);
    scene.add(sunLight);

    // 10. Interactive Drag & Mouse Handling
    const handleMouseDown = (e) => {
      mouseRef.current.isDragging = true;
      mouseRef.current.prevMouseX = e.clientX;
      mouseRef.current.prevMouseY = e.clientY;
    };

    const handleMouseUp = () => {
      mouseRef.current.isDragging = false;
    };

    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      mouseRef.current.targetX = x * 0.25;
      mouseRef.current.targetY = y * 0.18;

      if (mouseRef.current.isDragging) {
        const deltaX = e.clientX - mouseRef.current.prevMouseX;
        const deltaY = e.clientY - mouseRef.current.prevMouseY;
        earthPivot.rotation.y += deltaX * 0.006;
        earthPivot.rotation.x += deltaY * 0.003;
        mouseRef.current.prevMouseX = e.clientX;
        mouseRef.current.prevMouseY = e.clientY;
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    const handleTouchStart = (e) => {
      if (e.touches.length === 1) {
        mouseRef.current.isDragging = true;
        mouseRef.current.prevMouseX = e.touches[0].clientX;
        mouseRef.current.prevMouseY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e) => {
      if (mouseRef.current.isDragging && e.touches.length === 1) {
        const deltaX = e.touches[0].clientX - mouseRef.current.prevMouseX;
        earthPivot.rotation.y += deltaX * 0.008;
        mouseRef.current.prevMouseX = e.touches[0].clientX;
      }
    };

    const handleTouchEnd = () => {
      mouseRef.current.isDragging = false;
    };

    dom.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);

    // 11. Animation Loop
    let animationFrameId;
    const clock = new THREE.Clock();
    let flightProgress = 0;
    let drawProgress = 0;
    let pulseTime = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      if (!prefersReducedMotion) {
        // Smooth authentic West-to-East Earth rotation
        if (!mouseRef.current.isDragging) {
          earthPivot.rotation.y += 0.002;
        }

        // Natural cloud drift
        cloudsMesh.rotation.y += 0.0004;

        // Subtle camera/mouse parallax
        mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.05;
        mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.05;

        // Route line reveal
        if (drawProgress < routePointsCount) {
          drawProgress += delta * 70;
          routeGeo.setDrawRange(0, Math.min(routePointsCount, Math.floor(drawProgress)));
        }

        // Airplane movement along curve
        flightProgress = (flightProgress + delta * 0.1) % 1.0;
        const currentPos = primaryCurve.getPointAt(flightProgress);
        airplane.position.copy(currentPos);

        const tangent = primaryCurve.getTangentAt(flightProgress).normalize();
        const lookTarget = currentPos.clone().add(tangent);
        airplane.lookAt(lookTarget);

        // Marker Halo Pulse
        pulseTime += delta * 2.5;
        const pulseCycle = (Math.sin(pulseTime) + 1) / 2;
        markerRings.forEach((ring) => {
          const s = 1 + pulseCycle * 1.5;
          ring.mesh.scale.set(s, s, s);
          ring.mesh.material.opacity = 0.75 - pulseCycle * 0.55;
        });
      } else {
        routeGeo.setDrawRange(0, routePointsCount);
        airplane.position.copy(primaryCurve.getPointAt(0.5));
      }

      renderer.render(scene, camera);
    };

    animate();

    // 12. Responsive Resize
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth || 440;
      const newHeight = container.clientHeight || 440;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener("resize", handleResize);

    // 13. Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      dom.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("mousemove", handleMouseMove);
      dom.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("resize", handleResize);

      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }

      earthGeo.dispose();
      initialEarthTex.dispose();
      earthMat.dispose();
      cloudsGeo.dispose();
      cloudsInitialTex.dispose();
      cloudsMat.dispose();
      atmosphereGeo.dispose();
      atmosphereMat.dispose();
      routeGeo.dispose();
      routeMat.dispose();
      secGeo.dispose();
      secMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-[360px] sm:h-[420px] lg:h-[500px] flex items-center justify-center pointer-events-none select-none">
      {/* 3D Three.js Mount Canvas */}
      <div
        ref={mountRef}
        className="w-full h-full flex items-center justify-center pointer-events-auto cursor-grab active:cursor-grabbing"
        style={{ touchAction: "none" }}
      />

      {/* Floating Journey Tag (Top Right) */}
      <div className="absolute top-2 sm:top-6 right-0 sm:right-4 z-20 pointer-events-auto transition-transform duration-500 hover:-translate-y-1 hover:scale-105">
        <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-[#061426]/90 border border-sky-400/30 backdrop-blur-xl shadow-[0_16px_36px_rgba(0,0,0,0.4)]">
          <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300">
            <Plane className="w-4 h-4 -rotate-45" />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white tracking-tight">
                {activeRouteTag.origin} → {activeRouteTag.destination}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
            </div>
            <p className="text-[10px] font-semibold text-sky-200/90 mt-0.5">
              {activeRouteTag.duration} • <span className="text-emerald-400">{activeRouteTag.co2Savings}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Floating Live Simulation Tag (Bottom Left) */}
      <div className="absolute bottom-4 sm:bottom-8 left-0 sm:left-4 z-20 pointer-events-auto transition-transform duration-500 hover:-translate-y-1 hover:scale-105 hidden sm:block">
        <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-[#061426]/90 border border-white/15 backdrop-blur-xl shadow-[0_16px_36px_rgba(0,0,0,0.35)]">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div className="text-left">
            <p className="text-[10px] font-black uppercase tracking-wider text-sky-200">
              Live Earth Simulation
            </p>
            <p className="text-[11px] font-bold text-white/90">
              Orbital Trajectory • 99.2% Score
            </p>
          </div>
        </div>
      </div>

      {/* Subtle Drag Indicator (Bottom Right) */}
      <div className="absolute bottom-2 right-2 z-10 text-[9px] font-bold text-white/40 uppercase tracking-[0.2em] hidden lg:flex items-center gap-1">
        <Globe className="w-3 h-3 text-sky-400/60" />
        Interactive 3D Earth
      </div>
    </div>
  );
}
