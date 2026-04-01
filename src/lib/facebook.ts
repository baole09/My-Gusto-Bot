import type { NextRequest } from 'next/server';

const DEFAULT_LOCAL_ORIGIN = 'http://localhost:9002';

function stripTrailingSlash(value: string) {
  return value.replace(/\/+$/, '');
}

export function getFacebookAppOrigin(req?: NextRequest) {
  const configuredOrigin = stripTrailingSlash(process.env.NEXT_PUBLIC_APP_URL?.trim() ?? '');
  if (configuredOrigin) {
    return configuredOrigin;
  }

  if (req) {
    const forwardedHost = req.headers.get('x-forwarded-host');
    if (forwardedHost) {
      const forwardedProto =
        req.headers.get('x-forwarded-proto') ?? req.nextUrl.protocol.replace(/:$/, '');
      return stripTrailingSlash(`${forwardedProto}://${forwardedHost}`);
    }

    return stripTrailingSlash(req.nextUrl.origin);
  }

  return DEFAULT_LOCAL_ORIGIN;
}

export function buildFacebookAppUrl(
  pathname: string,
  req?: NextRequest,
  params?: Record<string, string | undefined>
) {
  const url = new URL(pathname, `${getFacebookAppOrigin(req)}/`);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value) {
        url.searchParams.set(key, value);
      }
    }
  }

  return url.toString();
}

export function buildFacebookRedirectUri(req?: NextRequest) {
  return buildFacebookAppUrl('/api/facebook/callback', req);
}

export function truncateFacebookErrorDetail(detail: string | null | undefined, maxLength = 180) {
  if (!detail) {
    return undefined;
  }

  const normalized = detail.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return undefined;
  }

  return normalized.length > maxLength ? `${normalized.slice(0, maxLength - 3)}...` : normalized;
}

export function getFacebookErrorMessage(payload: any, fallback: string) {
  const message = payload?.error?.message;
  return typeof message === 'string' && message.trim() ? message.trim() : fallback;
}
