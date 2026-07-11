import type { paths } from '../api-types';

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
}

export interface ApiTransport {
  request<TResponse>(path: string, options?: ApiRequestOptions): Promise<TResponse>;
}

export type BackendPaths = keyof paths;

export class HttpApiClient implements ApiTransport {
  constructor(
    private readonly baseUrl: string,
    private readonly getAccessToken?: () => string | null,
  ) {}

  async request<TResponse>(path: string, options: ApiRequestOptions = {}): Promise<TResponse> {
    const url = new URL(`${this.baseUrl}${path}`);

    if (options.query) {
      for (const [key, value] of Object.entries(options.query)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }

    const token = this.getAccessToken?.();
    const response = await fetch(url.toString(), {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers ?? {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<TResponse>;
  }
}

