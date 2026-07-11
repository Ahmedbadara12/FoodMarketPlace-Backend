export interface JobHandler {
  readonly type: string;
  handle(payload: Record<string, unknown>): Promise<void>;
}
