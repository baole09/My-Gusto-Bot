
"use client";

import { useState, useEffect, Suspense } from 'react';
import Header from '@/components/app/header';
import ImageUploader from '@/components/app/image-uploader';
import ResultsDisplay from '@/components/app/results-display';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, MessageSquare, Camera, ArrowRight, Utensils, Shirt, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSearchParams } from 'next/navigation';

function HomeContent() {
  const [imageDataUri, setImageDataUri] = useState<string | null>(null);
  const [mode, setMode] = useState<'selection' | 'upload' | 'results'>('selection');
  const [mounted, setMounted] = useState(false);
  const searchParams = useSearchParams();

  useEffect(() => {
    setMounted(true);
    const modeParam = searchParams.get('mode');
    if (modeParam === 'upload') {
      setMode('upload');
      setImageDataUri(null); // Reset image when switching back to upload mode
    } else if (!modeParam && mode !== 'results') {
      setMode('selection');
    }
  }, [searchParams]);

  const handleImageUpload = (dataUri: string) => {
    setImageDataUri(dataUri);
    setMode('results');
  };

  const handleReset = () => {
    setImageDataUri(null);
    setMode('selection');
  };

  if (!mounted) return null;

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-12 md:py-20">
        <div className="w-full max-w-5xl mx-auto">
          {mode === 'selection' && (
            <div className="space-y-16 animate-in fade-in slide-in-from-bottom-10 duration-1000">
              <div className="text-center space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/30 text-primary-foreground text-[10px] font-black uppercase tracking-[0.2em] shadow-sm">
                  <Sparkles className="h-4 w-4" />
                  Trí tuệ nhân tạo GustoBots
                </div>
                <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-foreground italic leading-tight">
                  Chọn cách bạn <br />
                  <span className="text-accent-foreground not-italic">Khám phá</span>
                </h1>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto font-medium leading-relaxed opacity-80">
                  GustoBots cung cấp hai phương thức tương tác chuyên sâu để bạn tối ưu hóa trải nghiệm Ẩm thực và Thời trang của mình.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                <Link href="/assistant" className="group">
                  <Card className="h-full bg-card/40 backdrop-blur-md border-none shadow-2xl hover:shadow-primary/20 hover:scale-[1.02] transition-all duration-500 overflow-hidden ring-1 ring-primary/10">
                    <CardContent className="p-10 flex flex-col items-center text-center space-y-6">
                      <div className="w-20 h-20 rounded-[2rem] bg-primary flex items-center justify-center shadow-lg group-hover:rotate-6 transition-transform">
                        <MessageSquare className="h-10 w-10 text-primary-foreground" />
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-3xl font-black italic">Trợ lý AI</h3>
                        <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                          Hỏi đáp trực tiếp về công thức món ăn Việt chuẩn vị hoặc nhờ tư vấn phối đồ theo 100 quy tắc màu sắc chuyên sâu.
                        </p>
                      </div>
                      <Button variant="ghost" className="rounded-full font-bold group-hover:text-primary group-hover:bg-primary/10">
                        Bắt đầu trò chuyện <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </Link>

                <Link href="/?mode=upload" className="group">
                  <Card className="h-full bg-card/40 backdrop-blur-md border-none shadow-2xl hover:shadow-accent/20 hover:scale-[1.02] transition-all duration-500 overflow-hidden ring-1 ring-primary/10 border-t-4 border-primary">
                    <CardContent className="p-10 flex flex-col items-center text-center space-y-6">
                      <div className="w-20 h-20 rounded-[2rem] bg-accent flex items-center justify-center shadow-lg group-hover:-rotate-6 transition-transform">
                        <Camera className="h-10 w-10 text-accent-foreground" />
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-3xl font-black italic">Phân tích ảnh</h3>
                        <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                          Tải ảnh món ăn để nhận diện công thức hoặc ảnh trang phục để nhận gợi ý phối phụ kiện chuẩn phong cách.
                        </p>
                      </div>
                      <Button variant="ghost" className="rounded-full font-bold group-hover:text-primary group-hover:bg-primary/10">
                        Tải ảnh lên ngay <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </Link>
              </div>

              <div className="flex flex-wrap justify-center gap-10 opacity-40 pt-10">
                <div className="flex items-center gap-3 font-bold uppercase tracking-widest text-[10px]">
                  <Utensils className="h-4 w-4" /> Ẩm thực truyền thống
                </div>
                <div className="flex items-center gap-3 font-bold uppercase tracking-widest text-[10px]">
                  <Shirt className="h-4 w-4" /> Thời trang cao cấp
                </div>
                <div className="flex items-center gap-3 font-bold uppercase tracking-widest text-[10px]">
                  <Sparkles className="h-4 w-4" /> Trí tuệ nhân tạo Việt
                </div>
              </div>
            </div>
          )}

          {mode === 'upload' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-700">
              <div className="flex items-center justify-between">
                <Link href="/" passHref>
                  <Button variant="ghost" className="rounded-full font-bold hover:bg-primary/20">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Quay lại trang chủ
                  </Button>
                </Link>
                <div className="text-right">
                   <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">Phân tích hình ảnh</p>
                </div>
              </div>
              <Card className="max-w-2xl mx-auto shadow-2xl border-none bg-card/80 backdrop-blur-md overflow-hidden ring-1 ring-primary/20 rounded-[3rem]">
                <CardContent className="p-12">
                  <ImageUploader onImageUpload={handleImageUpload} />
                </CardContent>
              </Card>
            </div>
          )}

          {mode === 'results' && imageDataUri && (
            <ResultsDisplay imageDataUri={imageDataUri} onReset={handleReset} />
          )}
        </div>
      </main>
      <footer className="py-12 border-t bg-card/30">
        <div className="container mx-auto px-4 text-center space-y-4">
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.4em] opacity-60">© 2024 GustoBots - Tinh hoa công nghệ Việt</p>
          <div className="flex justify-center gap-6 opacity-30">
             <div className="w-1.5 h-1.5 rounded-full bg-primary" />
             <div className="w-1.5 h-1.5 rounded-full bg-primary" />
             <div className="w-1.5 h-1.5 rounded-full bg-primary" />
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
