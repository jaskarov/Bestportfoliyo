import React, { useEffect, useRef, useState } from 'react';

/**
 * WebGPUCosmicCanvas — Tier-1 Hybrid WebGPU & WGSL Compute Shader Particle Engine.
 *
 * Capabilities:
 * - Runs 80,000 gravitational cosmic dust particles via WebGPU compute shaders.
 * - Simulates a central quantum gravitational lens with real viewport aspect correction.
 * - Graceful Canvas 2D fallback for devices without WebGPU support or after device loss.
 */
export const WebGPUCosmicCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [engineMode, setEngineMode] = useState<'webgpu' | 'canvas2d-fallback' | 'checking'>('checking');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let isDisposed = false;
    let animId = 0;
    let activeMode: 'webgpu' | 'canvas2d' | 'none' = 'none';
    let gpuDevice: GPUDevice | null = null;
    let fallbackCtx: CanvasRenderingContext2D | null = null;
    let canvasAspect = 1;
    let logicalWidth = 1;
    let logicalHeight = 1;

    const getDisplaySize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width || window.innerWidth));
      const height = Math.max(1, Math.round(rect.height || window.innerHeight));
      return { width, height };
    };

    const syncCanvasSize = (maxDpr: number) => {
      const { width, height } = getDisplaySize();
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      logicalWidth = width;
      logicalHeight = height;
      canvasAspect = width / height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      if (activeMode === 'canvas2d' && fallbackCtx) {
        fallbackCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    const mousePos = { x: 0, y: 0, active: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      mousePos.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mousePos.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mousePos.active = 1;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const destroyDevice = () => {
      if (gpuDevice) {
        const dev = gpuDevice;
        gpuDevice = null;
        try {
          dev.destroy();
        } catch {
          // Ignore already-destroyed GPU device.
        }
      }
    };

    const initFallback = () => {
      if (isDisposed || activeMode === 'canvas2d') return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      activeMode = 'canvas2d';
      fallbackCtx = ctx;
      syncCanvasSize(2);

      const numParticles = 600;
      const makeRadius = () =>
        50 + Math.random() * (Math.min(logicalWidth, logicalHeight) * 0.45);
      const particles = Array.from({ length: numParticles }, () => ({
        rNorm: makeRadius() / Math.max(1, Math.min(logicalWidth, logicalHeight)),
        angle: Math.random() * Math.PI * 2,
        speed: (0.002 + Math.random() * 0.003) * (Math.random() > 0.5 ? 1 : -1),
        size: 0.8 + Math.random() * 1.6,
        color: Math.random() > 0.5 ? 'rgba(212,175,55,' : 'rgba(0,240,255,',
        alpha: 0.2 + Math.random() * 0.4,
      }));

      const fallbackLoop = () => {
        if (isDisposed) return;
        ctx.clearRect(0, 0, logicalWidth, logicalHeight);

        const cx = logicalWidth / 2;
        const cy = logicalHeight / 2;
        const baseScale = Math.min(logicalWidth, logicalHeight);

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.angle += p.speed;
          const r = p.rNorm * baseScale;
          const x = cx + Math.cos(p.angle) * r;
          const y = cy + Math.sin(p.angle) * r * 0.6;

          ctx.fillStyle = `${p.color}${p.alpha})`;
          ctx.beginPath();
          ctx.arc(x, y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        animId = requestAnimationFrame(fallbackLoop);
      };

      animId = requestAnimationFrame(fallbackLoop);
      setEngineMode('canvas2d-fallback');
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(animId);
      destroyDevice();
      initFallback();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    const initWebGPU = async (): Promise<boolean> => {
      if (!navigator.gpu) return false;

      try {
        const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter || isDisposed) return false;

        const device = await adapter.requestDevice();
        if (isDisposed) {
          device.destroy();
          return false;
        }
        gpuDevice = device;

        device.lost.then((info) => {
          if (isDisposed || info.reason === 'destroyed') return;
          cancelAnimationFrame(animId);
          destroyDevice();
          initFallback();
        });

        const context = canvas.getContext('webgpu') as GPUCanvasContext | null;
        if (!context) {
          destroyDevice();
          return false;
        }

        const presentationFormat = navigator.gpu.getPreferredCanvasFormat();
        activeMode = 'webgpu';
        syncCanvasSize(1.5);

        context.configure({
          device,
          format: presentationFormat,
          alphaMode: 'premultiplied',
        });

        const numParticles = 80000;
        const particleByteSize = 32; // pos(2), vel(2), color(3), life(1) = 8 floats
        const initialParticleData = new Float32Array(numParticles * 8);

        for (let i = 0; i < numParticles; i++) {
          const idx = i * 8;
          const radius = 0.15 + Math.random() * 1.6;
          const angle = Math.random() * Math.PI * 2;
          initialParticleData[idx + 0] = Math.cos(angle) * radius;
          initialParticleData[idx + 1] = Math.sin(angle) * radius;
          const speed = 0.0015 / Math.sqrt(radius);
          initialParticleData[idx + 2] = -Math.sin(angle) * speed;
          initialParticleData[idx + 3] = Math.cos(angle) * speed;
          const colorType = Math.random();
          if (colorType > 0.6) {
            initialParticleData[idx + 4] = 0.95;
            initialParticleData[idx + 5] = 0.82;
            initialParticleData[idx + 6] = 0.45;
          } else if (colorType > 0.25) {
            initialParticleData[idx + 4] = 0.0;
            initialParticleData[idx + 5] = 0.94;
            initialParticleData[idx + 6] = 1.0;
          } else {
            initialParticleData[idx + 4] = 0.65;
            initialParticleData[idx + 5] = 0.35;
            initialParticleData[idx + 6] = 0.98;
          }
          initialParticleData[idx + 7] = 0.5 + Math.random() * 1.5;
        }

        const particleBuffers: GPUBuffer[] = [
          device.createBuffer({
            size: initialParticleData.byteLength,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
          }),
          device.createBuffer({
            size: initialParticleData.byteLength,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
          }),
        ];

        device.queue.writeBuffer(particleBuffers[0], 0, initialParticleData);
        device.queue.writeBuffer(particleBuffers[1], 0, initialParticleData);

        // Uniform buffer padded to 32 bytes (time, mouseX, mouseY, mouseActive, aspect, pad x3)
        const uniformBuffer = device.createBuffer({
          size: 32,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });
        const uniformData = new Float32Array(8);

        const wgslCode = `
          struct Particle {
            pos: vec2<f32>,
            vel: vec2<f32>,
            color: vec3<f32>,
            life: f32,
          };

          struct SimUniforms {
            time: f32,
            mouseX: f32,
            mouseY: f32,
            mouseActive: f32,
            aspect: f32,
            _pad0: f32,
            _pad1: f32,
            _pad2: f32,
          };

          @group(0) @binding(0) var<storage, read> currentParticles: array<Particle>;
          @group(0) @binding(1) var<storage, read_write> nextParticles: array<Particle>;
          @group(0) @binding(2) var<uniform> uniforms: SimUniforms;

          @compute @workgroup_size(64)
          fn computeMain(@builtin(global_invocation_id) id: vec3<u32>) {
            let index = id.x;
            if (index >= arrayLength(&currentParticles)) { return; }

            var p = currentParticles[index];
            let center = vec2<f32>(0.0, 0.0);
            let distToCenter = length(p.pos - center);
            let dirToCenter = select(vec2<f32>(0.0, 0.0), normalize(center - p.pos), distToCenter > 0.0001);

            let gravity = 0.000035 / max(distToCenter * distToCenter, 0.02);
            p.vel += dirToCenter * gravity;

            if (uniforms.mouseActive > 0.5) {
              let mousePos = vec2<f32>(uniforms.mouseX, uniforms.mouseY);
              let distToMouse = length(p.pos - mousePos);
              if (distToMouse > 0.0001 && distToMouse < 0.8) {
                let dirToMouse = normalize(mousePos - p.pos);
                let mouseForce = 0.00005 / (distToMouse + 0.1);
                p.vel += dirToMouse * mouseForce;
              }
            }

            p.vel *= 0.998;
            p.pos += p.vel;

            if (distToCenter < 0.05 || distToCenter > 2.2) {
              let angle = (f32(index) * 0.013) + uniforms.time * 0.1;
              let r = 0.5 + fract(sin(f32(index) * 78.233) * 43758.5453) * 1.2;
              p.pos = vec2<f32>(cos(angle) * r, sin(angle) * r);
              let speed = 0.0018 / sqrt(r);
              p.vel = vec2<f32>(-sin(angle) * speed, cos(angle) * speed);
            }

            nextParticles[index] = p;
          }

          struct VertexOutput {
            @builtin(position) position: vec4<f32>,
            @location(0) color: vec3<f32>,
            @location(1) life: f32,
          };

          @vertex
          fn vertMain(
            @location(0) pos: vec2<f32>,
            @location(1) vel: vec2<f32>,
            @location(2) color: vec3<f32>,
            @location(3) life: f32,
          ) -> VertexOutput {
            var output: VertexOutput;
            output.position = vec4<f32>(pos.x, pos.y * uniforms.aspect, 0.0, 1.0);
            output.color = color;
            output.life = life;
            return output;
          }

          @fragment
          fn fragMain(in: VertexOutput) -> @location(0) vec4<f32> {
            let alpha = clamp(in.life * 0.35, 0.05, 0.55);
            return vec4<f32>(in.color, alpha);
          }
        `;

        const shaderModule = device.createShaderModule({ code: wgslCode });

        const computePipeline = device.createComputePipeline({
          layout: 'auto',
          compute: {
            module: shaderModule,
            entryPoint: 'computeMain',
          },
        });

        const renderPipeline = device.createRenderPipeline({
          layout: 'auto',
          vertex: {
            module: shaderModule,
            entryPoint: 'vertMain',
            buffers: [
              {
                arrayStride: particleByteSize,
                stepMode: 'vertex',
                attributes: [
                  { shaderLocation: 0, offset: 0, format: 'float32x2' },
                  { shaderLocation: 1, offset: 8, format: 'float32x2' },
                  { shaderLocation: 2, offset: 16, format: 'float32x3' },
                  { shaderLocation: 3, offset: 28, format: 'float32' },
                ],
              },
            ],
          },
          fragment: {
            module: shaderModule,
            entryPoint: 'fragMain',
            targets: [
              {
                format: presentationFormat,
                blend: {
                  color: {
                    srcFactor: 'src-alpha',
                    dstFactor: 'one',
                    operation: 'add',
                  },
                  alpha: {
                    srcFactor: 'zero',
                    dstFactor: 'one',
                    operation: 'add',
                  },
                },
              },
            ],
          },
          primitive: {
            topology: 'point-list',
          },
        });

        const computeBindGroups = [
          device.createBindGroup({
            layout: computePipeline.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: particleBuffers[0] } },
              { binding: 1, resource: { buffer: particleBuffers[1] } },
              { binding: 2, resource: { buffer: uniformBuffer } },
            ],
          }),
          device.createBindGroup({
            layout: computePipeline.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: particleBuffers[1] } },
              { binding: 1, resource: { buffer: particleBuffers[0] } },
              { binding: 2, resource: { buffer: uniformBuffer } },
            ],
          }),
        ];

        let step = 0;
        const startTime = performance.now();

        const renderLoop = () => {
          if (isDisposed || !gpuDevice) return;

          const now = (performance.now() - startTime) * 0.001;
          uniformData[0] = now;
          uniformData[1] = mousePos.x;
          uniformData[2] = mousePos.y;
          uniformData[3] = mousePos.active;
          uniformData[4] = canvasAspect;
          device.queue.writeBuffer(uniformBuffer, 0, uniformData);

          const commandEncoder = device.createCommandEncoder();

          const computePass = commandEncoder.beginComputePass();
          computePass.setPipeline(computePipeline);
          computePass.setBindGroup(0, computeBindGroups[step % 2]);
          computePass.dispatchWorkgroups(Math.ceil(numParticles / 64));
          computePass.end();

          const textureView = context.getCurrentTexture().createView();
          const renderPass = commandEncoder.beginRenderPass({
            colorAttachments: [
              {
                view: textureView,
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                loadOp: 'clear',
                storeOp: 'store',
              },
            ],
          });
          renderPass.setPipeline(renderPipeline);
          renderPass.setVertexBuffer(0, particleBuffers[(step + 1) % 2]);
          renderPass.draw(numParticles);
          renderPass.end();

          device.queue.submit([commandEncoder.finish()]);
          step++;

          animId = requestAnimationFrame(renderLoop);
        };

        animId = requestAnimationFrame(renderLoop);
        setEngineMode('webgpu');
        return true;
      } catch (err) {
        console.warn('WebGPU init failed, switching to Canvas 2D fallback:', err);
        destroyDevice();
        activeMode = 'none';
        return false;
      }
    };

    initWebGPU().then((success) => {
      if (!success && !isDisposed) {
        initFallback();
      }
    });

    const handleResize = () => {
      if (activeMode === 'webgpu') {
        syncCanvasSize(1.5);
      } else if (activeMode === 'canvas2d') {
        syncCanvasSize(2);
      }
    };
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animId);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      destroyDevice();
    };
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-[1]">
      <canvas ref={canvasRef} className="w-full h-full block" />

      <div className="absolute bottom-4 left-6 hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/40 border border-white/5 backdrop-blur-md">
        <span className="h-1.5 w-1.5 rounded-full bg-[#00f0ff] animate-pulse" />
        <span className="text-[9px] font-mono tracking-widest text-white/40 uppercase">
          ENGINE:{' '}
          {engineMode === 'webgpu'
            ? '⚡ WEBGPU 120FPS'
            : engineMode === 'canvas2d-fallback'
            ? '✦ CANVAS 2D COSMIC'
            : 'INITIALIZING'}
        </span>
      </div>
    </div>
  );
};
