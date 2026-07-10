export interface HealthResponse {
  status: 'ok';
  uptime: number;
  timestamp: string;
}

export interface ReadinessResponse {
  status: 'ready';
  database: 'ok';
  timestamp: string;
}
