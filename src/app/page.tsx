"use client";

import { useState, useEffect, Suspense } from 'react';
import Header from '@/components/app/header';
import ImageUploader from '@/components/app/image-uploader';
import ResultsDisplay from '@/components/app/results-display';
import { Sparkles, MessageSquare, Camera, ArrowRight, Utensils, Shirt, ArrowLeft, ChefHat, Star, UtensilsCrossed } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSearchParams } from 'next/navigation';

const FLOATING_ITEMS = [
  { emoji: '🍜', x: '8%',  y: '18%', delay: '0s',    dur: '5.5s', size: 'text-4xl' },
  { emoji: '👘', x: '88%', y: '12%', delay: '0.8s',  dur: '7s',   size: 'text-3xl' },
  { emoji: '🌸', x: '5%',  y: '70%', delay: '1.5s',  dur: '6s',   size: 'text-2xl' },
  { emoji: '🎏', x: '92%', y: '65%', delay: '0.3s',  dur: '8s',   size: 'text-3xl' },
  { emoji: '🍲', x: '15%', y: '88%', delay: '2s',    dur: '5s',   size: 'text-2xl' },
  { emoji: '🏮', x: '80%', y: '82%', delay: '1.2s',  dur: '6.5s', size: 'text-3xl' },
  { emoji: '🥢', x: '50%', y: '5%',  delay: '0.5s',  dur: '7.5s', size: 'text-xl'  },
  { emoji: '🌿', x: '72%', y: '38%', delay: '2.5s',  dur: '9s',   size: 'text-2xl' },
];

const MARQUEE_ITEMS = [
  { icon: <Utensils className="h-4 w-4" />, text: 'Ẩm thực Việt Nam' },
  { icon: <Shirt className="h-4 w-4" />, text: 'Thời trang cao cấp' },
  { icon: <Sparkles className="h-4 w-4" />, text: 'AI Combo độc quyền' },
  { icon: <ChefHat className="h-4 w-4" />, text: 'Công thức chuẩn vị' },
  { icon: <Star className="h-4 w-4" />, text: 'Phối màu chuyên sâu' },
  { icon: <Camera className="h-4 w-4" />, text: 'Nhận diện hình ảnh' },
];

function HomeContent() {
  const [imageDataUri, setImageDataUri] = useState<string | null>(null);
  const [mode, setMode] = useState<'selection' | 'upload' | 'results'>('selection');
  const [mounted, setMounted] = useState(false);
  const searchParams = useSearchParams();
  const modeParam = searchParams.get('mode');

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!mounted) return;
    if (modeParam === 'upload') {
      setMode('upload');
      setImageDataUri(null);
    } else if (!modeParam && mode !== 'results') {
      setMode('selection');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeParam, mounted]);

  const handleImageUpload = (dataUri: string) => {
    setImageDataUri(dataUri);
    setMode('results');
  };

  const handleReset = () => {
    setImageDataUri(null);
    setMode('upload');
  };

  if (!mounted) return null;

  return (
    <div className="flex flex-col min-h-screen bg-background overflow-x-hidden">
      <Header />

      <main className="flex-grow">
        {/* ── Selection Mode ── */}
        {mode === 'selection' && (
          <div className="relative">
            {/* Animated gradient mesh background */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden -z-10">
              <div
                className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full opacity-20 animate-gradient"
                style={{
                  background: 'radial-gradient(circle, hsl(22,92%,52%) 0%, transparent 70%)',
                  animationDuration: '8s',
                }}
              />
              <div
                className="absolute top-1/3 -right-40 w-[500px] h-[500px] rounded-full opacity-15 animate-gradient"
                style={{
                  background: 'radial-gradient(circle, hsl(340,68%,52%) 0%, transparent 70%)',
                  animationDuration: '11s',
                  animationDelay: '2s',
                }}
              />
              <div
                className="absolute bottom-0 left-1/3 w-[400px] h-[400px] rounded-full opacity-10 animate-gradient"
                style={{
                  background: 'radial-gradient(circle, hsl(22,92%,52%) 0%, transparent 70%)',
                  animationDuration: '14s',
                  animationDelay: '4s',
                }}
              />
              {/* Grid pattern */}
              <div
                className="absolute inset-0 opacity-[0.03]"
                style={{
                  backgroundImage: 'linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)',
                  backgroundSize: '60px 60px',
                }}
              />
            </div>

            {/* Floating decorative emojis */}
            {FLOATING_ITEMS.map((item, i) => (
              <div
                key={i}
                className={cn('pointer-events-none select-none absolute hidden md:block opacity-20', item.size)}
                style={{
                  left: item.x,
                  top: item.y,
                  animation: `float ${item.dur} ease-in-out infinite`,
                  animationDelay: item.delay,
                }}
              >
                {item.emoji}
              </div>
            ))}

            <div className="container mx-auto px-4 py-16 md:py-28 max-w-5xl">
              <div className="space-y-20 animate-fade-up">

                {/* ── Hero ── */}
                <div className="text-center space-y-8">
                  {/* Badge */}
                  <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-primary/30 bg-primary/8 shadow-sm animate-fade-up">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                    </span>
                    <span className="text-[11px] font-black uppercase tracking-[0.25em] text-primary">
                      Trí tuệ nhân tạo GustoBots
                    </span>
                  </div>

                  {/* Headline */}
                  <div className="space-y-2 delay-100 animate-fade-up">
                    <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-[0.9] italic">
                      <span className="text-foreground">Ẩm thực.</span>
                      <br />
                      <span className="text-gradient-gold">Thời trang.</span>
                      <br />
                      <span className="text-foreground/30 not-italic text-4xl md:text-6xl font-light tracking-wide">
                        — kết hợp hoàn hảo.
                      </span>
                    </h1>
                  </div>

                  <p className="text-base md:text-lg text-muted-foreground max-w-xl mx-auto font-medium leading-relaxed delay-200 animate-fade-up">
                    GustoBots là chatbot AI đầu tiên tư vấn song song cả
                    <span className="text-primary font-bold"> công thức Việt </span>
                    lẫn
                    <span className="text-accent font-bold"> phong cách thời trang</span>
                    — bằng một trải nghiệm duy nhất.
                  </p>
                </div>

                {/* ── Cards ── */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto delay-300 animate-fade-up">
                  {/* Trợ lý AI */}
                  <Link href="/assistant" className="group">
                    <div className="relative h-full rounded-[2rem] overflow-hidden border border-border/60 bg-card shadow-xl transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:border-primary/40">
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                        style={{ background: 'radial-gradient(circle at 50% 0%, hsl(22,92%,52%,0.12) 0%, transparent 70%)' }} />
                      <div className="absolute top-0 right-0 w-32 h-32 rounded-bl-[4rem] bg-primary/8" />

                      <div className="relative p-10 flex flex-col items-start space-y-6">
                        <div className="relative">
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                            <MessageSquare className="h-8 w-8 text-white" />
                          </div>
                          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-primary to-accent opacity-0 group-hover:opacity-30 blur-md transition-opacity duration-300" />
                        </div>

                        <div className="space-y-3 text-left">
                          <h3 className="text-3xl font-black italic">Trợ lý AI</h3>
                          <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                            Hỏi đáp trực tiếp về công thức món ăn Việt chuẩn vị hoặc nhờ tư vấn phối đồ theo 100+ quy tắc màu sắc chuyên sâu.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 text-sm font-bold text-primary group-hover:gap-3 transition-all">
                          Bắt đầu trò chuyện
                          <ArrowRight className="h-4 w-4" />
                        </div>
                      </div>
                    </div>
                  </Link>

                  {/* Phân tích ảnh */}
                  <Link href="/?mode=upload" className="group">
                    <div className="relative h-full rounded-[2rem] overflow-hidden border border-border/60 bg-card shadow-xl transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:border-accent/40">
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                        style={{ background: 'radial-gradient(circle at 50% 0%, hsl(340,68%,52%,0.12) 0%, transparent 70%)' }} />
                      <div className="absolute top-0 right-0 w-32 h-32 rounded-bl-[4rem] bg-accent/8" />

                      <div className="absolute top-5 right-5 px-2.5 py-1 rounded-full bg-accent text-white text-[9px] font-black uppercase tracking-widest shadow-md">
                        ✦ Combo AI
                      </div>

                      <div className="relative p-10 flex flex-col items-start space-y-6">
                        <div className="relative">
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent to-primary flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">
                            <Camera className="h-8 w-8 text-white" />
                          </div>
                          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-accent to-primary opacity-0 group-hover:opacity-30 blur-md transition-opacity duration-300" />
                        </div>

                        <div className="space-y-3 text-left">
                          <h3 className="text-3xl font-black italic">Phân tích ảnh</h3>
                          <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                            Tải ảnh lên để nhận diện công thức, gợi ý phối đồ, và trải nghiệm
                            <span className="text-accent font-bold"> Combo Ẩm thực × Thời trang</span> độc quyền.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 text-sm font-bold text-accent group-hover:gap-3 transition-all">
                          Tải ảnh lên ngay
                          <ArrowRight className="h-4 w-4" />
                        </div>
                      </div>
                    </div>
                  </Link>

                  {/* Thực đơn thông minh */}
                  <Link href="/menu" className="group">
                    <div className="relative h-full rounded-[2rem] overflow-hidden border border-border/60 bg-card shadow-xl transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:border-emerald-500/40">
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                        style={{ background: 'radial-gradient(circle at 50% 0%, hsl(152,60%,40%,0.12) 0%, transparent 70%)' }} />
                      <div className="absolute top-0 right-0 w-32 h-32 rounded-bl-[4rem] bg-emerald-500/8" />

                      <div className="relative p-10 flex flex-col items-start space-y-6">
                        <div className="relative">
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                            <UtensilsCrossed className="h-8 w-8 text-white" />
                          </div>
                          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-400 opacity-0 group-hover:opacity-30 blur-md transition-opacity duration-300" />
                        </div>

                        <div className="space-y-3 text-left">
                          <h3 className="text-3xl font-black italic">Thực đơn</h3>
                          <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                            Lên thực đơn 7 ngày cân bằng dinh dưỡng cho gia đình, hoặc tạo thực đơn
                            <span className="text-emerald-600 font-bold"> sự kiện tiệc tùng</span> chuyên nghiệp.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 text-sm font-bold text-emerald-600 group-hover:gap-3 transition-all">
                          Tạo thực đơn ngay
                          <ArrowRight className="h-4 w-4" />
                        </div>
                      </div>
                    </div>
                  </Link>

                  {/* Fashion Try-On */}
                  <Link href="/tryon" className="group">
                    <div className="relative h-full rounded-[2rem] overflow-hidden border border-border/60 bg-card shadow-xl transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:border-violet-500/40">
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                        style={{ background: 'radial-gradient(circle at 50% 0%, hsl(265,60%,52%,0.12) 0%, transparent 70%)' }} />
                      <div className="absolute top-0 right-0 w-32 h-32 rounded-bl-[4rem] bg-violet-500/8" />

                      <div className="absolute top-5 right-5 px-2.5 py-1 rounded-full bg-gradient-to-r from-violet-500 to-pink-500 text-white text-[9px] font-black uppercase tracking-widest shadow-md">
                        ✦ AI Image
                      </div>

                      <div className="relative p-10 flex flex-col items-start space-y-6">
                        <div className="relative">
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">
                            <Shirt className="h-8 w-8 text-white" />
                          </div>
                          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 opacity-0 group-hover:opacity-30 blur-md transition-opacity duration-300" />
                        </div>

                        <div className="space-y-3 text-left">
                          <h3 className="text-3xl font-black italic">Thử đồ ảo</h3>
                          <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                            Upload ảnh của bạn và trang phục — AI sẽ
                            <span className="text-violet-600 font-bold"> ghép ảnh thử đồ thực tế</span> và phân tích độ phù hợp toàn diện.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 text-sm font-bold text-violet-600 group-hover:gap-3 transition-all">
                          Thử đồ ngay
                          <ArrowRight className="h-4 w-4" />
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>

                {/* ── Stats bar ── */}
                <div className="flex flex-wrap justify-center gap-8 md:gap-16 delay-500 animate-fade-up">
                  {[
                    { num: '500+', label: 'Công thức Việt' },
                    { num: '100+', label: 'Quy tắc màu sắc' },
                    { num: '∞',    label: 'Combo AI độc quyền' },
                  ].map((s) => (
                    <div key={s.label} className="text-center">
                      <p className="text-3xl font-black italic text-gradient-gold">{s.num}</p>
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold mt-1">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* ── Marquee strip ── */}
                <div className="relative overflow-hidden rounded-2xl border border-border/40 bg-card/60 py-4 delay-700 animate-fade-up">
                  <div className="marquee-track animate-marquee whitespace-nowrap">
                    {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
                      <span key={i} className="inline-flex items-center gap-2.5 mx-8 text-[11px] font-black uppercase tracking-widest text-muted-foreground/60">
                        <span className="text-primary">{item.icon}</span>
                        {item.text}
                        <span className="mx-4 text-border">✦</span>
                      </span>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* ── Upload Mode ── */}
        {mode === 'upload' && (
          <div className="container mx-auto px-4 py-12 max-w-5xl space-y-8 animate-fade-up">
            <div className="flex items-center justify-between">
              <Link href="/" passHref>
                <Button variant="ghost" className="rounded-full font-bold hover:bg-primary/10 hover:text-primary gap-2">
                  <ArrowLeft className="h-4 w-4" /> Quay lại trang chủ
                </Button>
              </Link>
              <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/20">
                <Camera className="h-3.5 w-3.5 text-accent" />
                <span className="text-[10px] font-black uppercase tracking-widest text-accent">Phân tích hình ảnh AI</span>
              </div>
            </div>
            <div className="max-w-2xl mx-auto">
              <ImageUploader onImageUpload={handleImageUpload} />
            </div>
          </div>
        )}

        {/* ── Results Mode ── */}
        {mode === 'results' && imageDataUri && (
          <div className="container mx-auto px-4 py-12 max-w-5xl">
            <ResultsDisplay imageDataUri={imageDataUri} onReset={handleReset} />
          </div>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="py-10 border-t border-border/40 bg-card/30 backdrop-blur-sm">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Sparkles className="h-3.5 w-3.5 text-white" />
              </div>
              <span className="text-sm font-black italic text-foreground/70">GustoBots</span>
            </div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.3em] opacity-50">
              © 2024 GustoBots — Tinh hoa công nghệ Việt
            </p>
            <div className="flex items-center gap-2 opacity-30">
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse delay-200" />
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse delay-300" />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  );
}
