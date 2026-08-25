import type { Logger } from '@/src/shared/domain/ports/Logger';

/** Logger minimo en JSON, apto para `docker logs`. */
export class ConsoleLogger implements Logger {
  info(message: string, context?: Record<string, unknown>): void {
    this.write('info', message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.write('warn', message, context);
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.write('error', message, context);
  }

  private write(level: string, message: string, context?: Record<string, unknown>): void {
    const line = JSON.stringify({
      level,
      message,
      timestamp: new Date().toISOString(),
      ...(context ?? {}),
    });

    if (level === 'error') console.error(line);
    else if (level === 'warn') console.warn(line);
    else console.log(line);
  }
}
