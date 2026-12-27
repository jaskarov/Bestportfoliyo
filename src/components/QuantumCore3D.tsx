import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * QuantumCore3D — Tier-1 2026+ Interactive 3D Artifact.
 * 
 * Features:
 * - Floating Obsidian & Frosted Glass Gyroscopic Rings.
 * - Central Quantum Icosahedron Core with golden synaptic energy.
 * - GSAP ScrollTrigger Scrollytelling (Exploded View): Rings separate, core levitates, revealing architectural specs.
 * - Apple VisionOS Spatial 3D Audio dispatch on drag/rotate.
 * - Silky smooth mouse drag physics with inertia and momentum.
 */
export const QuantumCore3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [explodedTelemetry, setExplodedTelemetry] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene
    const scene = new THREE.Scene();

    // Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 14.2);

    // Renderer with ACESFilmic tone mapping
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    // Lighting (Dark Luxury Studio Setup)
    const goldLight = new THREE.PointLight(0xd4af37, 45, 30);
    goldLight.position.set(6, 6, 8);
    scene.add(goldLight);

    const cyanLight = new THREE.PointLight(0x00f0ff, 35, 30);
    cyanLight.position.set(-6, -5, 6);
    scene.add(cyanLight);

    const violetLight = new THREE.PointLight(0x8b5cf6, 20, 25);
    violetLight.position.set(0, -8, -4);
    scene.add(violetLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(ambientLight);

    // Master Artifact Group
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 0.5, 0);
    scene.add(coreGroup);

    // ----------------------------------------------------
    // 1. Central Quantum Core (Floating faceted crystal)
    // ----------------------------------------------------
    const coreGeo = new THREE.IcosahedronGeometry(1.6, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x08090d,
      emissive: 0x00f0ff,
      emissiveIntensity: 0.15,
      roughness: 0.12,
      metalness: 0.88,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      reflectivity: 0.9,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreGroup.add(coreMesh);

    // Golden wireframe lattice around the core
    const wireGeo = new THREE.IcosahedronGeometry(1.64, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    coreGroup.add(wireMesh);

    // ----------------------------------------------------
    // 2. Inner Gyroscopic Ring (Obsidian Titanium)
    // ----------------------------------------------------
    const ring1Geo = new THREE.TorusGeometry(2.4, 0.045, 32, 100);
    const ring1Mat = new THREE.MeshStandardMaterial({
      color: 0x1a1c23,
      metalness: 0.95,
      roughness: 0.18,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    coreGroup.add(ring1);

    const ring1NodesGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const nodeGeo = new THREE.SphereGeometry(0.08, 16, 16);
      const nodeMat = new THREE.MeshBasicMaterial({ color: 0xd4af37 });
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.set(Math.cos(angle) * 2.4, Math.sin(angle) * 2.4, 0);
      ring1NodesGroup.add(node);
    }
    ring1.add(ring1NodesGroup);

    // ----------------------------------------------------
    // 3. Middle Gyroscopic Ring (Laser Cyan Beveled)
    // ----------------------------------------------------
    const ring2Geo = new THREE.TorusGeometry(3.3, 0.038, 32, 120);
    const ring2Mat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00f0ff,
      emissiveIntensity: 0.3,
      metalness: 0.9,
      roughness: 0.2,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = Math.PI / 3;
    ring2.rotation.y = Math.PI / 4;
    coreGroup.add(ring2);

    // ----------------------------------------------------
    // 4. Outer Orbital Ring (Frosted Quartz Crystal)
    // ----------------------------------------------------
    const ring3Geo = new THREE.TorusGeometry(4.2, 0.032, 32, 140);
    const ring3Mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.5,
      roughness: 0.1,
      transparent: true,
      opacity: 0.45,
    });
    const ring3 = new THREE.Mesh(ring3Geo, ring3Mat);
    ring3.rotation.x = -Math.PI / 4;
    ring3.rotation.z = Math.PI / 6;
    coreGroup.add(ring3);

    // ----------------------------------------------------
    // 5. Floating Quantum Dust Particles
    // ----------------------------------------------------
    const particleCount = 75;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      const radius = 2.0 + Math.random() * 3.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      pPos[i] = radius * Math.sin(phi) * Math.cos(theta);
      pPos[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
      pPos[i + 2] = radius * Math.cos(phi);
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xd4af37,
      size: 0.055,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(pGeo, pMat);
    coreGroup.add(particles);

    // ----------------------------------------------------
    // 6. GSAP ScrollTrigger Scrollytelling (Exploded View)
    // ----------------------------------------------------
    const explosion = {
      ring1Scale: 1.0,
      ring2Scale: 1.0,
      ring3Scale: 1.0,
      ring2Z: 0,
      ring3Z: 0,
      coreLevitateY: 0,
      coreEmissive: 0.15,
      cameraZ: 14.2,
      progress: 0,
    };

    const heroSection = container.closest('section') || container;
    const scrollTriggerInstance = ScrollTrigger.create({
      trigger: heroSection,
      start: 'top top',
      end: 'bottom top',
      scrub: 1.2,
      onUpdate: (self) => {
        const p = self.progress;
        explosion.progress = p;
        setExplodedTelemetry(p);

        // Exploded view progression
        explosion.ring3Scale = 1.0 + p * 0.55;
        explosion.ring3Z = p * 3.2;
        explosion.ring2Scale = 1.0 + p * 0.35;
        explosion.ring2Z = -p * 2.8;
        explosion.ring1Scale = 1.0 + p * 0.18;
        explosion.coreLevitateY = p * 1.6;
        explosion.coreEmissive = 0.15 + p * 0.85;
        explosion.cameraZ = 14.2 - p * 2.0;
      },
    });

    // ----------------------------------------------------
    // 7. Interactive Drag Physics & Spatial Audio Dispatch
    // ----------------------------------------------------
    let isDragging = false;
    let prevMousePos = { x: 0, y: 0 };
    let targetRotation = { x: 0.2, y: -0.3 };
    let velocity = { x: 0, y: 0 };

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      isDragging = true;
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      prevMousePos = { x: clientX, y: clientY };
    };

    const onPointerMove = (e: MouseEvent | TouchEvent) => {
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

      if (isDragging) {
        const deltaX = clientX - prevMousePos.x;
        const deltaY = clientY - prevMousePos.y;
        velocity.x = deltaX * 0.005;
        velocity.y = deltaY * 0.005;
        targetRotation.y += velocity.x;
        targetRotation.x += velocity.y;
        prevMousePos = { x: clientX, y: clientY };

        // Dispatch Apple VisionOS Spatial Audio Event
        window.dispatchEvent(
          new CustomEvent('jasper:spatial-audio', {
            detail: {
              x: (clientX / window.innerWidth - 0.5) * 4,
              y: (0.5 - clientY / window.innerHeight) * 3,
              velocity: Math.hypot(velocity.x, velocity.y),
            },
          })
        );
      } else {
        // Gentle cursor hover gravity sway
        const normX = (clientX / window.innerWidth - 0.5) * 2;
        const normY = (clientY / window.innerHeight - 0.5) * 2;
        targetRotation.y = normX * 0.45;
        targetRotation.x = -normY * 0.35;
      }
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('mouseup', onPointerUp);
    window.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);

    // Resize
    const handleResize = () => {
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    // ----------------------------------------------------
    // 8. Silky 60/120 FPS Render Loop + Context Recovery
    // ----------------------------------------------------
    let animId = 0;
    let isDisposed = false;
    let contextLost = false;
    const clock = new THREE.Clock();

    const render = () => {
      if (isDisposed || contextLost) return;
      const time = clock.getElapsedTime();

      // Inertial damping & continuous organic orbit
      if (!isDragging) {
        ring1.rotation.x += 0.008;
        ring1.rotation.y += 0.012;

        ring2.rotation.y -= 0.009;
        ring2.rotation.z += 0.006;

        ring3.rotation.z += 0.005;
        ring3.rotation.x -= 0.007;

        coreMesh.rotation.y += 0.01;
        wireMesh.rotation.y -= 0.015;
        particles.rotation.y += 0.002;

        const breathe = 1 + Math.sin(time * 1.5) * 0.03;
        coreMesh.scale.set(breathe, breathe, breathe);
        wireMesh.scale.set(breathe, breathe, breathe);
      }

      // Apply Exploded View from ScrollTrigger
      ring3.scale.setScalar(explosion.ring3Scale);
      ring3.position.z = explosion.ring3Z;

      ring2.scale.setScalar(explosion.ring2Scale);
      ring2.position.z = explosion.ring2Z;

      ring1.scale.setScalar(explosion.ring1Scale);

      coreMesh.position.y = explosion.coreLevitateY;
      wireMesh.position.y = explosion.coreLevitateY;
      coreMat.emissiveIntensity = explosion.coreEmissive;
      camera.position.z = explosion.cameraZ;

      // Smooth lerp towards target rotation
      coreGroup.rotation.x += (targetRotation.x - coreGroup.rotation.x) * 0.06;
      coreGroup.rotation.y += (targetRotation.y - coreGroup.rotation.y) * 0.06;

      // Dynamic studio lighting orbit
      goldLight.position.x = Math.sin(time * 0.8) * 7;
      goldLight.position.z = Math.cos(time * 0.8) * 7;
      cyanLight.position.x = Math.cos(time * 0.6) * -7;
      cyanLight.position.z = Math.sin(time * 0.6) * 7;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(render);
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(animId);
    };

    const handleContextRestored = () => {
      if (isDisposed) return;
      contextLost = false;
      render();
    };

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    render();

    return () => {
      isDisposed = true;
      scrollTriggerInstance.kill();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      window.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('touchend', onPointerUp);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);

      // Clean disposal
      ring1NodesGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      ring3Geo.dispose();
      ring3Mat.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-auto z-0 flex items-center justify-center overflow-hidden">
      <div
        ref={containerRef}
        aria-hidden="true"
        className="w-full h-full cursor-grab active:cursor-grabbing"
        style={{
          maskImage: 'radial-gradient(ellipse 70% 70% at 50% 46%, black 50%, transparent 85%)',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 70% at 50% 46%, black 50%, transparent 85%)',
        }}
      />

      {/* Dynamic Holographic Architecture Telemetry Tags during Exploded View */}
      {explodedTelemetry > 0.15 && (
        <div
          className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 sm:p-12 lg:p-16 transition-opacity duration-300 z-10"
          style={{ opacity: Math.min(1, (explodedTelemetry - 0.15) * 2.5) }}
        >
          {/* Top-Left Tag */}
          <div className="self-start flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/60 border border-[#00f0ff]/30 backdrop-blur-xl shadow-[0_0_20px_rgba(0,240,255,0.15)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#00f0ff] animate-ping" />
            <span className="text-[10px] font-mono tracking-widest text-[#00f0ff] uppercase font-bold">
              [01: TITANIUM GYRO // WEBGPU WGSL]
            </span>
          </div>

          {/* Center-Right Tag */}
          <div className="self-end flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/60 border border-[#d4af37]/30 backdrop-blur-xl shadow-[0_0_20px_rgba(212,175,55,0.15)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d4af37]" />
            <span className="text-[10px] font-mono tracking-widest text-[#F5D77F] uppercase font-bold">
              [02: QUANTUM CORE // LOCAL-FIRST 0MS]
            </span>
          </div>

          {/* Bottom-Left Tag */}
          <div className="self-start flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/60 border border-[#c084fc]/30 backdrop-blur-xl shadow-[0_0_20px_rgba(192,132,252,0.15)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#c084fc] animate-pulse" />
            <span className="text-[10px] font-mono tracking-widest text-[#e9d5ff] uppercase font-bold">
              [03: SYNAPTIC CORE // GEMINI LIVE WEBRTC]
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
