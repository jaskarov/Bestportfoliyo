declare module '@vercel/node' {
  export interface VercelRequest {
    method?: string;
    body?: unknown;
    headers: Record<string, string | string[] | undefined>;
    socket?: {
      remoteAddress?: string;
    };
  }

  export interface VercelResponse {
    setHeader(name: string, value: string | string[]): this;
    status(statusCode: number): this;
    json(body: unknown): this;
  }
}
