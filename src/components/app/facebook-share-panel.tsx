'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

type FacebookPage = { id: string; name: string; access_token: string };
type Status = 'idle' | 'disconnected' | 'connected' | 'posting' | 'success' | 'error';
type FacebookPagesResponse = {
  pages?: FacebookPage[];
  warning?: string;
  error?: string;
  detail?: string;
};

type FacebookShareProps = {
  caption: string;
  hashtags: string;
  imageDataUri: string;
};

function getFacebookAuthErrorMessage(code: string | null, detail: string | null) {
  if (detail) {
    return detail;
  }

  switch (code) {
    case 'denied':
    case 'access_denied':
      return 'Bạn đã hủy kết nối Facebook.';
    case 'state_mismatch':
      return 'Phiên kết nối Facebook đã hết hạn. Vui lòng thử lại.';
    case 'missing_code':
      return 'Facebook không trả về mã xác thực.';
    case 'config_missing':
      return 'Cấu hình Facebook trên server chưa đầy đủ.';
    case 'server':
      return 'Máy chủ chưa hoàn tất đăng nhập Facebook.';
    default:
      return 'Đã xảy ra lỗi khi kết nối Facebook. Vui lòng thử lại.';
  }
}

export default function FacebookSharePanel({
  caption,
  hashtags,
  imageDataUri,
}: FacebookShareProps) {
  const [status, setStatus] = useState<Status>('idle');
  const [pages, setPages] = useState<FacebookPage[]>([]);
  const [selectedPage, setSelectedPage] = useState<FacebookPage | null>(null);
  const [postLink, setPostLink] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [connectionHint, setConnectionHint] = useState('');
  const { toast } = useToast();

  const checkConnection = useCallback(async () => {
    setStatus('idle');
    setErrorMsg('');

    try {
      const res = await fetch('/api/facebook/pages');
      const data = (await res.json().catch(() => ({}))) as FacebookPagesResponse;

      if (res.status === 401) {
        setPages([]);
        setSelectedPage(null);
        setConnectionHint(
          data.detail ?? 'Phiên Facebook đã hết hạn hoặc chưa được kết nối.'
        );
        setStatus('disconnected');
        return;
      }

      if (!res.ok) {
        throw new Error(data.detail ?? 'Không thể tải danh sách Trang Facebook.');
      }

      const nextPages = data.pages ?? [];
      setPages(nextPages);
      setSelectedPage((current) =>
        nextPages.find((page) => page.id === current?.id) ?? nextPages[0] ?? null
      );
      setConnectionHint(
        data.warning === 'no_pages'
          ? 'Tài khoản đã kết nối nhưng chưa có Facebook Page nào khả dụng để đăng bài.'
          : ''
      );
      setStatus('connected');
    } catch (err) {
      setConnectionHint('');
      setErrorMsg(err instanceof Error ? err.message : 'Không thể kết nối Facebook.');
      setStatus('disconnected');
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get('fb_connected') === '1') {
      toast({
        title: 'Facebook đã kết nối!',
        description: 'Chọn trang để đăng ảnh.',
      });
      window.history.replaceState({}, '', `${window.location.pathname}?mode=upload`);
    } else if (params.get('fb_error')) {
      toast({
        variant: 'destructive',
        title: 'Kết nối thất bại',
        description: getFacebookAuthErrorMessage(
          params.get('fb_error'),
          params.get('fb_error_detail')
        ),
      });
      window.history.replaceState({}, '', `${window.location.pathname}?mode=upload`);
    }

    checkConnection();
  }, [checkConnection, toast]);

  const handleConnect = () => {
    window.location.href = '/api/facebook/auth';
  };

  const handlePost = async () => {
    if (!selectedPage) {
      return;
    }

    setStatus('posting');
    setErrorMsg('');

    try {
      const res = await fetch('/api/facebook/post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageId: selectedPage.id,
          pageToken: selectedPage.access_token,
          imageDataUri,
          caption,
          hashtags,
        }),
      });
      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error ?? 'Đăng thất bại.');
      }

      setPostLink(data.permalink);
      setStatus('success');
      toast({
        title: 'Đã đăng lên Facebook!',
        description: `Bài viết đã đăng lên "${selectedPage.name}"`,
      });
    } catch (err: any) {
      setErrorMsg(err.message ?? 'Đã xảy ra lỗi.');
      setStatus('error');
      toast({
        variant: 'destructive',
        title: 'Đăng thất bại',
        description: err.message,
      });
    }
  };

  if (status === 'idle') {
    return (
      <div className="flex items-center gap-2 text-muted-foreground text-xs pt-3">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Đang kiểm tra kết nối...</span>
      </div>
    );
  }

  if (status === 'disconnected') {
    return (
      <div className="pt-4 border-t border-border/60 space-y-2">
        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
          Đăng lên mạng xã hội
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={handleConnect}
          className="gap-2 h-9 rounded-xl text-xs font-bold border-[#1877F2]/40 text-[#1877F2] hover:bg-[#1877F2]/8 hover:border-[#1877F2] transition-all"
        >
          <svg className="h-4 w-4 fill-[#1877F2]" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
          Kết nối Facebook
        </Button>
        <p className="text-[10px] text-muted-foreground/60">
          Đăng ảnh + chú thích + hashtag lên Trang Facebook chỉ với 1 click.
        </p>
        {connectionHint && (
          <p className="text-[10px] text-amber-700 bg-amber-50 rounded-lg px-3 py-2 border border-amber-200">
            {connectionHint}
          </p>
        )}
        {errorMsg && (
          <p className="text-[10px] text-destructive bg-destructive/5 rounded-lg px-3 py-2">
            {errorMsg}
          </p>
        )}
        <p className="text-[10px] text-muted-foreground/60">
          Nếu Facebook báo lỗi redirect URI, hãy thêm
          {' '}
          <span className="font-mono">/api/facebook/callback</span>
          {' '}
          với đúng origin hiện tại vào danh sách Valid OAuth Redirect URIs trong Facebook App.
        </p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="pt-4 border-t border-border/60 space-y-3">
        <div className="flex items-center gap-2 text-green-600">
          <CheckCircle2 className="h-4 w-4" />
          <p className="text-sm font-bold">Đăng lên Facebook thành công!</p>
        </div>
        {postLink && (
          <a
            href={postLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-[#1877F2] font-medium hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            Xem bài viết trên Facebook
          </a>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setStatus('connected');
            setPostLink('');
          }}
          className="text-[10px] text-muted-foreground h-7 px-2"
        >
          Đăng lại
        </Button>
      </div>
    );
  }

  return (
    <div className="pt-4 border-t border-border/60 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
          Đăng lên Facebook
        </p>
        <button
          onClick={handleConnect}
          className="text-[10px] text-muted-foreground/50 hover:text-primary transition-colors"
        >
          Đổi tài khoản
        </button>
      </div>

      <Select
        value={selectedPage?.id ?? ''}
        onValueChange={(value) =>
          setSelectedPage(pages.find((page) => page.id === value) ?? null)
        }
        disabled={status === 'posting'}
      >
        <SelectTrigger className="h-9 text-xs rounded-xl border-border/60">
          <SelectValue
            placeholder={pages.length === 0 ? 'Không có trang nào' : 'Chọn Trang Facebook...'}
          />
        </SelectTrigger>
        <SelectContent>
          {pages.map((page) => (
            <SelectItem key={page.id} value={page.id} className="text-xs">
              {page.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {connectionHint && (
        <p className="text-[10px] text-amber-700 bg-amber-50 rounded-lg px-3 py-2 border border-amber-200">
          {connectionHint}
        </p>
      )}

      {caption && (
        <div className="bg-muted/30 rounded-xl p-3 border border-border/40 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
            Xem trước
          </p>
          <p className="text-xs italic text-foreground/80 line-clamp-2">"{caption}"</p>
          <p className="text-[10px] text-primary/60 truncate">{hashtags}</p>
        </div>
      )}

      {errorMsg && (
        <p className="text-[10px] text-destructive bg-destructive/5 rounded-lg px-3 py-2">
          {errorMsg}
        </p>
      )}

      <Button
        size="sm"
        onClick={handlePost}
        disabled={!selectedPage || status === 'posting' || pages.length === 0}
        className="w-full gap-2 text-xs rounded-xl h-9 font-bold bg-[#1877F2] hover:bg-[#1877F2]/90 text-white border-none transition-all hover:scale-[1.02] active:scale-95"
      >
        {status === 'posting' ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Đang đăng bài...
          </>
        ) : (
          <>
            <Share2 className="h-3.5 w-3.5" />
            Đăng lên {selectedPage ? `"${selectedPage.name}"` : 'Facebook'}
          </>
        )}
      </Button>
    </div>
  );
}
