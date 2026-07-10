import helmet from 'helmet';

interface SecurityApp {
  use(middleware: unknown): unknown;
  disable?(setting: string): unknown;
  getHttpAdapter?(): {
    getInstance?(): {
      disable?(setting: string): unknown;
    };
  };
}

export function applySecurityConfig(app: SecurityApp): void {
  const httpServer = app.getHttpAdapter?.().getInstance?.();
  const disableHeader = app.disable ?? httpServer?.disable;

  disableHeader?.call(httpServer ?? app, 'x-powered-by');
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
}
