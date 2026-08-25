import { ValidationError } from '@/src/shared/domain/errors';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** Peticion de pagina normalizada (page es 1-based). */
export class PageRequest {
  private constructor(
    readonly page: number,
    readonly perPage: number,
  ) {}

  static of(page?: number | string | null, perPage?: number | string | null): PageRequest {
    const parsedPage = PageRequest.toPositiveInt(page, 1, 'page');
    const parsedPerPage = PageRequest.toPositiveInt(perPage, DEFAULT_PAGE_SIZE, 'perPage');

    if (parsedPerPage > MAX_PAGE_SIZE) {
      throw new ValidationError(`perPage no puede superar ${MAX_PAGE_SIZE}`, {
        received: parsedPerPage,
      });
    }

    return new PageRequest(parsedPage, parsedPerPage);
  }

  private static toPositiveInt(
    raw: number | string | null | undefined,
    fallback: number,
    field: string,
  ): number {
    if (raw === undefined || raw === null || raw === '') return fallback;
    const value = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isInteger(value) || value < 1) {
      throw new ValidationError(`${field} debe ser un entero mayor o igual a 1`, { received: raw });
    }
    return value;
  }

  get offset(): number {
    return (this.page - 1) * this.perPage;
  }

  get limit(): number {
    return this.perPage;
  }
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export function buildPage<T>(items: T[], total: number, request: PageRequest): Page<T> {
  return {
    items,
    total,
    page: request.page,
    perPage: request.perPage,
    totalPages: request.perPage > 0 ? Math.ceil(total / request.perPage) : 0,
  };
}
