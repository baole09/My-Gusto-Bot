import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  buildFacebookAppUrl,
  buildFacebookRedirectUri,
  getFacebookErrorMessage,
  truncateFacebookErrorDetail,
} from '@/lib/facebook';

export const dynamic = 'force-dynamic';

async function readJsonSafely(res: Response) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const appId = process.env.FACEBOOK_APP_ID?.trim();
  const appSecret = process.env.FACEBOOK_APP_SECRET?.trim();
  const redirectUri = buildFacebookRedirectUri(req);

  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const errorParam = searchParams.get('error');
  const errorReason = searchParams.get('error_reason');
  const errorDescription = searchParams.get('error_description');

  const cookieStore = await cookies();
  const savedState = cookieStore.get('fb_oauth_state')?.value;
  cookieStore.delete('fb_oauth_state');

  if (!appId || !appSecret) {
    return NextResponse.redirect(
      buildFacebookAppUrl('/', req, {
        fb_error: 'config_missing',
        fb_error_detail: 'Thieu FACEBOOK_APP_ID hoac FACEBOOK_APP_SECRET tren server.',
      })
    );
  }

  if (errorParam) {
    return NextResponse.redirect(
      buildFacebookAppUrl('/', req, {
        fb_error: errorParam,
        fb_error_detail: truncateFacebookErrorDetail(errorDescription ?? errorReason),
      })
    );
  }

  if (!code) {
    return NextResponse.redirect(
      buildFacebookAppUrl('/', req, {
        fb_error: 'missing_code',
        fb_error_detail: 'Facebook khong tra ve ma xac thuc.',
      })
    );
  }

  if (!savedState || savedState !== state) {
    return NextResponse.redirect(
      buildFacebookAppUrl('/', req, {
        fb_error: 'state_mismatch',
        fb_error_detail: 'Phien ket noi da het han hoac khong khop.',
      })
    );
  }

  try {
    // Exchange code → short-lived token
    const tokenRes = await fetch(
      `https://graph.facebook.com/v21.0/oauth/access_token?` +
        new URLSearchParams({
          client_id: appId,
          client_secret: appSecret,
          redirect_uri: redirectUri,
          code,
        }).toString()
    );
    const tokenData = await readJsonSafely(tokenRes);
    if (!tokenRes.ok || !tokenData?.access_token) {
      throw new Error(
        getFacebookErrorMessage(tokenData, 'Facebook tu choi doi ma dang nhap.')
      );
    }
    const shortToken = tokenData.access_token as string;

    // Exchange short-lived → long-lived (~60 days)
    const longRes = await fetch(
      `https://graph.facebook.com/v21.0/oauth/access_token?` +
        new URLSearchParams({
          grant_type: 'fb_exchange_token',
          client_id: appId,
          client_secret: appSecret,
          fb_exchange_token: shortToken,
        }).toString()
    );
    const longData = await readJsonSafely(longRes);
    if (!longRes.ok || !longData?.access_token) {
      throw new Error(
        getFacebookErrorMessage(longData, 'Facebook khong cap duoc long-lived token.')
      );
    }
    const longToken = longData.access_token as string;

    cookieStore.set('fb_user_token', longToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 24 * 60 * 60,
      path: '/',
    });

    return NextResponse.redirect(
      buildFacebookAppUrl('/', req, {
        fb_connected: '1',
      })
    );
  } catch (err) {
    console.error('[Facebook callback]', err);
    return NextResponse.redirect(
      buildFacebookAppUrl('/', req, {
        fb_error: 'server',
        fb_error_detail: truncateFacebookErrorDetail(
          err instanceof Error ? err.message : 'Khong the hoan tat dang nhap Facebook.'
        ),
      })
    );
  }
}
