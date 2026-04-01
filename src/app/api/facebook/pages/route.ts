import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET() {
  const cookieStore = await cookies();
  const userToken = cookieStore.get('fb_user_token')?.value;

  if (!userToken) {
    return NextResponse.json({ error: 'not_connected' }, { status: 401 });
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/me/accounts?` +
        new URLSearchParams({ fields: 'id,name,access_token', access_token: userToken }).toString()
    );
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      if (data?.error?.code === 190) {
        cookieStore.delete('fb_user_token');
        return NextResponse.json(
          {
            error: 'token_expired',
            detail: data?.error?.message ?? 'Phien Facebook da het han. Hay ket noi lai.',
          },
          { status: 401 }
        );
      }
      return NextResponse.json(
        {
          error: 'graph_error',
          detail: data?.error?.message ?? 'Khong lay duoc danh sach Trang Facebook.',
        },
        { status: 502 }
      );
    }

    const pages = (data?.data ?? []).map((p: any) => ({
      id: p.id,
      name: p.name,
      access_token: p.access_token,
    }));

    return NextResponse.json({
      pages,
      warning: pages.length === 0 ? 'no_pages' : undefined,
    });
  } catch (err) {
    console.error('[Facebook pages]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}
