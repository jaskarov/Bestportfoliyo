/// <reference types="vite/client" />

interface GPUAdapterOptions {
  powerPreference?: 'low-power' | 'high-performance';
}

interface GPUBufferDescriptor {
  size: number;
  usage: number;
  label?: string;
}

interface GPUBuffer {
  destroy(): void;
}

interface GPUQueue {
  writeBuffer(
    buffer: GPUBuffer,
    bufferOffset: number,
    data: ArrayBuffer | ArrayBufferView,
    dataOffset?: number,
    size?: number
  ): void;
  submit(commandBuffers: GPUCommandBuffer[]): void;
}

interface GPUShaderModule {}

interface GPUComputePipeline {
  getBindGroupLayout(index: number): GPUBindGroupLayout;
}

interface GPURenderPipeline {}

interface GPUBindGroupLayout {}

interface GPUBindGroup {}

interface GPUBindGroupEntry {
  binding: number;
  resource: { buffer: GPUBuffer };
}

interface GPUComputePassEncoder {
  setPipeline(pipeline: GPUComputePipeline): void;
  setBindGroup(index: number, bindGroup: GPUBindGroup): void;
  dispatchWorkgroups(workgroupCountX: number): void;
  end(): void;
}

interface GPUTextureView {}

interface GPUTexture {
  createView(): GPUTextureView;
}

interface GPURenderPassEncoder {
  setPipeline(pipeline: GPURenderPipeline): void;
  setVertexBuffer(slot: number, buffer: GPUBuffer): void;
  draw(vertexCount: number): void;
  end(): void;
}

interface GPUCommandBuffer {}

interface GPUCommandEncoder {
  beginComputePass(): GPUComputePassEncoder;
  beginRenderPass(descriptor: {
    colorAttachments: Array<{
      view: GPUTextureView;
      clearValue: { r: number; g: number; b: number; a: number };
      loadOp: 'clear' | 'load';
      storeOp: 'store' | 'discard';
    }>;
  }): GPURenderPassEncoder;
  finish(): GPUCommandBuffer;
}

interface GPUDeviceLostInfo {
  readonly reason: 'unknown' | 'destroyed';
  readonly message: string;
}

interface GPUDevice {
  readonly queue: GPUQueue;
  readonly lost: Promise<GPUDeviceLostInfo>;
  createBuffer(descriptor: GPUBufferDescriptor): GPUBuffer;
  createShaderModule(descriptor: { code: string }): GPUShaderModule;
  createComputePipeline(descriptor: {
    layout: 'auto';
    compute: { module: GPUShaderModule; entryPoint: string };
  }): GPUComputePipeline;
  createRenderPipeline(descriptor: {
    layout: 'auto';
    vertex: {
      module: GPUShaderModule;
      entryPoint: string;
      buffers: Array<{
        arrayStride: number;
        stepMode: 'vertex' | 'instance';
        attributes: Array<{
          shaderLocation: number;
          offset: number;
          format: 'float32' | 'float32x2' | 'float32x3' | 'float32x4';
        }>;
      }>;
    };
    fragment: {
      module: GPUShaderModule;
      entryPoint: string;
      targets: Array<{
        format: string;
        blend?: {
          color: { srcFactor: string; dstFactor: string; operation: string };
          alpha: { srcFactor: string; dstFactor: string; operation: string };
        };
      }>;
    };
    primitive: { topology: 'point-list' | 'triangle-list' };
  }): GPURenderPipeline;
  createBindGroup(descriptor: {
    layout: GPUBindGroupLayout;
    entries: GPUBindGroupEntry[];
  }): GPUBindGroup;
  createCommandEncoder(): GPUCommandEncoder;
  destroy(): void;
}

interface GPUAdapter {
  requestDevice(): Promise<GPUDevice>;
}

interface GPU {
  requestAdapter(options?: GPUAdapterOptions): Promise<GPUAdapter | null>;
  getPreferredCanvasFormat(): string;
}

interface GPUCanvasContext {
  configure(config: {
    device: GPUDevice;
    format: string;
    alphaMode?: 'opaque' | 'premultiplied';
  }): void;
  getCurrentTexture(): GPUTexture;
}

interface Navigator {
  readonly gpu?: GPU;
}

declare const GPUBufferUsage: {
  readonly COPY_DST: number;
  readonly UNIFORM: number;
  readonly VERTEX: number;
  readonly STORAGE: number;
};
