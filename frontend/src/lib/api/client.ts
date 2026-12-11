const API_URL = (
    process.env.NEXT_PUBLIC_API_URL ??
    "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        public readonly details?: unknown,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

interface ApiRequestOptions extends RequestInit {
    timeout?: number;
}

export async function apiRequest<T>(
    endpoint: string,
    options: ApiRequestOptions = {},
): Promise<T> {
    const {
        timeout = 15_000,
        signal,
        headers,
        ...requestOptions
    } = options;

    const timeoutSignal = AbortSignal.timeout(timeout);

    const requestSignal = signal
        ? AbortSignal.any([signal, timeoutSignal])
        : timeoutSignal;

    const requestHeaders = new Headers(headers);

    requestHeaders.set("Accept", "application/json");

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...requestOptions,
        signal: requestSignal,
        headers: requestHeaders,
        cache: "no-store",
    });

    if (!response.ok) {
        const details = await response.json().catch(() => null);

        throw new ApiError(
        `API request failed (${response.status})`,
        response.status,
        details,
        );
    }

    return response.json() as Promise<T>;
}