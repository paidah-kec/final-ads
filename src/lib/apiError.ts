import { NextResponse } from 'next/server';

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export function handleApiError(
  error: unknown,
  fallbackMessage: string,
  overrides?: {
    unauthorizedMessage?: string;
    forbiddenMessage?: string;
  }
) {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  const message = error instanceof Error ? error.message : '';

  if (message === 'UNAUTHORIZED') {
    return NextResponse.json(
      { error: overrides?.unauthorizedMessage || 'Silakan login terlebih dahulu.' },
      { status: 401 }
    );
  }

  if (message === 'FORBIDDEN') {
    return NextResponse.json(
      { error: overrides?.forbiddenMessage || 'Akses ditolak. Peran Anda tidak memiliki izin untuk aksi ini.' },
      { status: 403 }
    );
  }

  console.error('[API Error]', error);

  const errorMessage =
    message.startsWith('Konfigurasi Firebase Admin')
      ? message
      : fallbackMessage;

  return NextResponse.json({ error: errorMessage }, { status: 500 });
}
