import { NextResponse } from 'next/server';

import type { Page } from '@/src/shared/domain/primitives/Pagination';

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface ApiSuccessBody<T> {
  data: T;
  meta?: Record<string, unknown>;
}

export function ok<T>(data: T, meta?: Record<string, unknown>, init?: ResponseInit) {
  return NextResponse.json<ApiSuccessBody<T>>({ data, ...(meta ? { meta } : {}) }, { status: 200, ...init });
}

export function created<T>(data: T, meta?: Record<string, unknown>) {
  return NextResponse.json<ApiSuccessBody<T>>({ data, ...(meta ? { meta } : {}) }, { status: 201 });
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

/** Respuesta de coleccion paginada: `data` es el arreglo y `meta` la paginacion. */
export function paginated<T>(page: Page<T>, extraMeta?: Record<string, unknown>) {
  return ok(page.items, {
    pagination: {
      total: page.total,
      page: page.page,
      perPage: page.perPage,
      totalPages: page.totalPages,
    },
    ...(extraMeta ?? {}),
  });
}

export function failure(
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>,
) {
  return NextResponse.json<ApiErrorBody>(
    { error: { code, message, ...(details ? { details } : {}) } },
    { status },
  );
}
