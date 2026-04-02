'use client';

import { useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
} from 'firebase/auth';
import { Sparkles, Mail, Lock, Eye, EyeOff, ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FirebaseContext } from '@/firebase/provider';
import { cn } from '@/lib/utils';

function mapFirebaseError(code: string): string {
  const map: Record<string, string> = {
    'auth/user-not-found':         'Email không tồn tại trong hệ thống.',
    'auth/wrong-password':         'Mật khẩu không đúng.',
    'auth/invalid-credential':     'Email hoặc mật khẩu không đúng.',
    'auth/email-already-in-use':   'Email này đã được đăng ký.',
    'auth/weak-password':          'Mật khẩu phải có ít nhất 6 ký tự.',
    'auth/invalid-email':          'Địa chỉ email không hợp lệ.',
    'auth/network-request-failed': 'Lỗi kết nối mạng. Vui lòng thử lại.',
    'auth/popup-closed-by-user':   'Đã đóng cửa sổ đăng nhập Google.',
    'auth/too-many-requests':      'Quá nhiều lần thử. Vui lòng thử lại sau.',
  };
  return map[code] ?? 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}

type Tab = 'login' | 'register';

export default function AuthPage() {
  const context = useContext(FirebaseContext);
  const auth = context?.auth ?? null;
  const router = useRouter();

  const [tab, setTab] = useState<Tab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (!context?.isUserLoading && context?.user) {
      router.replace('/');
    }
  }, [context?.user, context?.isUserLoading, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!auth) return;
    setLoading(true);
    setError('');
    try {
      if (tab === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      router.push('/');
    } catch (err: any) {
      setError(mapFirebaseError(err.code ?? ''));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    if (!auth) return;
    setLoading(true);
    setError('');
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      router.push('/');
    } catch (err: any) {
      setError(mapFirebaseError(err.code ?? ''));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-12">
      {/* Back button */}
      <div className="w-full max-w-md mb-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Quay lại trang chủ
        </Link>
      </div>

      <div className="w-full max-w-md rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden">
        {/* Header strip */}
        <div className="relative bg-gradient-to-br from-primary to-accent p-8 text-white text-center overflow-hidden">
          <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full bg-white/8" />
          <div className="relative">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 shadow-lg">
              <Sparkles className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-2xl font-black italic">GustoBots</h1>
            <p className="text-sm text-white/70 mt-1 font-medium">
              {tab === 'login' ? 'Chào mừng trở lại!' : 'Tạo tài khoản mới'}
            </p>
          </div>
        </div>

        <div className="p-8 space-y-6">
          {/* Tab switcher */}
          <div className="flex rounded-2xl bg-muted p-1 gap-1">
            {(['login', 'register'] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => { setTab(t); setError(''); }}
                className={cn(
                  'flex-1 py-2 rounded-xl text-sm font-black transition-all',
                  tab === t
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t === 'login' ? 'Đăng nhập' : 'Đăng ký'}
              </button>
            ))}
          </div>

          {/* Google sign-in */}
          <Button
            type="button"
            variant="outline"
            onClick={handleGoogle}
            disabled={loading}
            className="w-full rounded-2xl font-bold gap-3 h-11 border-border/60 hover:border-primary/40 hover:bg-primary/5"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Tiếp tục với Google
          </Button>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">hoặc</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Email/password form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="ten@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  className="pl-10 rounded-2xl border-border/60 h-11 focus:border-primary"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Mật khẩu</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={tab === 'register' ? 'Ít nhất 6 ký tự' : '••••••••'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="pl-10 pr-10 rounded-2xl border-border/60 h-11 focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm font-medium text-destructive">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full rounded-2xl h-11 font-black text-sm bg-gradient-to-r from-primary to-accent text-white hover:opacity-90 shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:scale-100"
            >
              {loading ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Đang xử lý...</>
              ) : tab === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            {tab === 'login' ? 'Chưa có tài khoản? ' : 'Đã có tài khoản? '}
            <button
              type="button"
              onClick={() => { setTab(tab === 'login' ? 'register' : 'login'); setError(''); }}
              className="font-black text-primary hover:underline"
            >
              {tab === 'login' ? 'Đăng ký ngay' : 'Đăng nhập'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
