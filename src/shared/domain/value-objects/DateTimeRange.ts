import { ValidationError } from '@/src/shared/domain/errors';

/** Rango temporal cerrado [start, end]. Modela la vigencia de una campana. */
export class DateTimeRange {
  private constructor(
    readonly start: Date,
    readonly end: Date,
  ) {}

  static create(start: Date | string, end: Date | string, label = 'La vigencia'): DateTimeRange {
    const from = DateTimeRange.parse(start, `${label}: fecha inicial`);
    const to = DateTimeRange.parse(end, `${label}: fecha final`);

    if (to.getTime() <= from.getTime()) {
      throw new ValidationError(`${label} debe terminar despues de la fecha inicial`, {
        startsAt: from.toISOString(),
        endsAt: to.toISOString(),
      });
    }

    return new DateTimeRange(from, to);
  }

  private static parse(value: Date | string, label: string): Date {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new ValidationError(`${label} no es una fecha valida`, { received: String(value) });
    }
    return date;
  }

  contains(instant: Date): boolean {
    const time = instant.getTime();
    return time >= this.start.getTime() && time <= this.end.getTime();
  }

  startsAfter(instant: Date): boolean {
    return instant.getTime() < this.start.getTime();
  }

  endedBefore(instant: Date): boolean {
    return instant.getTime() > this.end.getTime();
  }

  /** Segundos que le quedan de vigencia; 0 si ya expiro. */
  remainingSecondsAt(instant: Date): number {
    return Math.max(0, Math.floor((this.end.getTime() - instant.getTime()) / 1000));
  }

  toJSON(): { startsAt: string; endsAt: string } {
    return { startsAt: this.start.toISOString(), endsAt: this.end.toISOString() };
  }
}
