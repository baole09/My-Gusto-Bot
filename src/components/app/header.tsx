
'use client';

import Link from 'next/link';
import { Sparkles, MessageSquare, Camera, Home, UtensilsCrossed, Shirt } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';
import { usePathname, useSearchParams } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get('mode');

  return (
    <header className="py-4 px-6 sticky top-0 z-50 border-b border-border/40">
      {/* Glassmorphism backdrop */}
      <div className="absolute inset-0 bg-background/75 backdrop-blur-2xl -z-10" />
      {/* Subtle top gradient line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-60" />

      <div className="container mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group transition-all shrink-0">
          <div className="relative">
            <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-primary to-accent opacity-0 group-hover:opacity-50 blur-md transition-all duration-300" />
            <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 mb-0.5">
              Vietnamese AI
            </span>
            <h1 className="text-xl font-black tracking-tighter italic">
              <span className="text-foreground">Gusto</span>
              <span
                className="animate-shimmer"
                style={{
                  background: 'linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 50%, hsl(var(--primary)) 100%)',
                  backgroundSize: '200% auto',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                Bots
              </span>
            </h1>
          </div>
        </Link>

        {/* Nav */}
        <nav className="flex items-center gap-1.5 bg-card/60 backdrop-blur-sm p-1.5 rounded-2xl border border-border/50 shadow-sm">
          <Link href="/" passHref>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'rounded-xl font-bold text-xs h-9 px-4 transition-all gap-2',
                pathname === '/' && !modeParam
                  ? 'bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-md hover:opacity-90'
                  : 'hover:bg-primary/10 hover:text-primary'
              )}
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Trang chủ</span>
            </Button>
          </Link>

          <Link href="/?mode=upload" passHref>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'rounded-xl font-bold text-xs h-9 px-4 transition-all gap-2',
                pathname === '/' && modeParam === 'upload'
                  ? 'bg-gradient-to-r from-accent to-accent/80 text-accent-foreground shadow-md hover:opacity-90'
                  : 'hover:bg-accent/10 hover:text-accent'
              )}
            >
              <Camera className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Phân tích</span>
            </Button>
          </Link>

          <Link href="/assistant" passHref>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'rounded-xl font-bold text-xs h-9 px-4 transition-all gap-2',
                pathname === '/assistant'
                  ? 'bg-gradient-to-r from-primary to-accent text-white shadow-md hover:opacity-90'
                  : 'hover:bg-primary/10 hover:text-primary'
              )}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Trợ lý</span>
            </Button>
          </Link>

          <Link href="/menu" passHref>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'rounded-xl font-bold text-xs h-9 px-4 transition-all gap-2',
                pathname === '/menu'
                  ? 'bg-gradient-to-r from-primary to-accent text-white shadow-md hover:opacity-90'
                  : 'hover:bg-primary/10 hover:text-primary'
              )}
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Thực đơn</span>
            </Button>
          </Link>

          <Link href="/tryon" passHref>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'rounded-xl font-bold text-xs h-9 px-4 transition-all gap-2',
                pathname === '/tryon'
                  ? 'bg-gradient-to-r from-accent to-primary text-white shadow-md hover:opacity-90'
                  : 'hover:bg-accent/10 hover:text-accent'
              )}
            >
              <Shirt className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Thử đồ</span>
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}
