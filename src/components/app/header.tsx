
'use client';

import Link from 'next/link';
import { Sparkles, MessageSquare, Camera, Home, Utensils, Shirt } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';
import { usePathname, useSearchParams } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get('mode');

  return (
    <header className="py-5 px-6 border-b bg-card/60 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group transition-all">
          <div className="bg-primary p-2.5 rounded-[1.2rem] shadow-lg group-hover:scale-110 transition-all group-hover:rotate-3">
            <Sparkles className="w-6 h-6 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-2xl font-black tracking-tighter text-foreground italic leading-none">
              GustoBots <span className="text-accent-foreground not-italic">AI</span>
            </h1>
            <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-muted-foreground mt-1 opacity-70">Premium Assistant</span>
          </div>
        </Link>
        
        <nav className="flex items-center gap-2 sm:gap-4">
          <div className="hidden lg:flex items-center gap-8 mr-8">
             <div className="flex items-center gap-2.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 hover:text-primary transition-colors cursor-default">
                <Utensils className="h-4 w-4" /> Ẩm thực
             </div>
             <div className="flex items-center gap-2.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 hover:text-primary transition-colors cursor-default">
                <Shirt className="h-4 w-4" /> Thời trang
             </div>
          </div>
          
          <div className="flex items-center gap-1.5 bg-muted/30 p-1.5 rounded-full border">
            <Link href="/" passHref>
              <Button 
                variant={pathname === '/' && !modeParam ? 'default' : 'ghost'} 
                size="sm"
                className={cn(
                  "rounded-full font-bold text-xs h-9 px-4 transition-all",
                  pathname === '/' && !modeParam ? "shadow-md" : "hover:bg-primary/20"
                )}
              >
                <Home className="mr-2 h-3.5 w-3.5" />
                Trang chủ
              </Button>
            </Link>
            <Link href="/?mode=upload" passHref>
              <Button 
                variant={pathname === '/' && modeParam === 'upload' ? 'default' : 'ghost'} 
                size="sm"
                className={cn(
                  "rounded-full font-bold text-xs h-9 px-4 transition-all",
                  pathname === '/' && modeParam === 'upload' ? "shadow-md" : "hover:bg-primary/20"
                )}
              >
                <Camera className="mr-2 h-3.5 w-3.5" />
                Phân tích
              </Button>
            </Link>
            <Link href="/assistant" passHref>
              <Button 
                variant={pathname === '/assistant' ? 'default' : 'ghost'} 
                size="sm"
                className={cn(
                  "rounded-full font-bold text-xs h-9 px-4 transition-all",
                  pathname === '/assistant' ? "shadow-md" : "hover:bg-primary/20"
                )}
              >
                <MessageSquare className="mr-2 h-3.5 w-3.5" />
                Trợ lý
              </Button>
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
