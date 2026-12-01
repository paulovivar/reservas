export interface ApiError {
  code: string;
  message: string;
}

const genericError: ApiError = {
  code: 'INTERNAL_ERROR',
  message: 'Ocurrió un problema. Intenta de nuevo más tarde',
};

const isApiError = (value: unknown): value is ApiError => {
  const { code, message } = (value ?? {}) as Partial<ApiError>;
  return typeof code === 'string' && typeof message === 'string';
};

/** Todo error lanzado por `api` ya es un ApiError; el resto se trata como genérico. */
export const toApiError = (error: unknown): ApiError => (isApiError(error) ? error : genericError);

type Method = 'GET' | 'POST' | 'DELETE';

export const api = async <T>(method: Method, path: string, body?: unknown): Promise<T> => {
  let payload: unknown;
  let ok = false;
  try {
    const response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      ...(body !== undefined && {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
    ok = response.ok;
    payload = response.status === 204 ? undefined : await response.json();
  } catch {
    throw genericError;
  }
  if (!ok) throw toApiError(payload);
  return payload as T;
};
