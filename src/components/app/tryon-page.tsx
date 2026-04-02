'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type DragEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  RotateCcw,
  Shirt,
  Sparkles,
  User,
  X,
} from 'lucide-react';

import MarkdownMessage from '@/components/app/markdown-message';
import Header from '@/components/app/header';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// ─── Helpers ────────────────────────────────────────────────────────────────
function fileToDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function parseScore(text: string): number | null {
  const match = text.match(/(\d+(?:\.\d+)?)\s*\/\s*10/);
  if (!match) return null;
  const score = parseFloat(match[1]);
  return score >= 0 && score <= 10 ? score : null;
}

function scoreLabel(score: number): { label: string; color: string } {
  if (score >= 8.5) return { label: 'Cực kỳ phù hợp', color: 'text-green-600' };
  if (score >= 7) return { label: 'Phù hợp tốt', color: 'text-emerald-600' };
  if (score >= 5.5) return { label: 'Tạm ổn', color: 'text-amber-600' };
  if (score >= 4) return { label: 'Cần điều chỉnh', color: 'text-orange-600' };
  return { label: 'Không phù hợp', color: 'text-red-600' };
}

// ─── Drop zone panel ─────────────────────────────────────────────────────────
type DropZoneProps = {
  label: string;
  sublabel: string;
  icon: React.ReactNode;
  accentClass: string;
  value: string | null;
  onChange: (uri: string) => void;
  onClear: () => void;
};

function DropZone({ label, sublabel, icon, accentClass, value, onChange, onClear }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ variant: 'destructive', title: 'Chỉ hỗ trợ hình ảnh', description: 'Vui lòng chọn tệp PNG, JPG hoặc WEBP.' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ variant: 'destructive', title: 'Ảnh quá lớn', description: 'Kích thước tối đa là 10MB.' });
      return;
    }
    try {
      const uri = await fileToDataUri(file);
      onChange(uri);
    } catch {
      toast({ variant: 'destructive', title: 'Lỗi đọc ảnh', description: 'Không thể đọc tệp này.' });
    }
  }

  const onDragOver = (e: DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = (e: DragEvent) => { e.preventDefault(); setIsDragging(false); };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setIsDragging(false); handleFile(e.dataTransfer.files[0]); };

  if (value) {
    return (
      <div className="relative group rounded-3xl overflow-hidden border-2 border-border bg-card aspect-[3/4] shadow-sm">
        <Image src={value} alt={label} fill className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <button
          type="button"
          onClick={onClear}
          className="absolute top-3 right-3 h-8 w-8 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="absolute bottom-0 left-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full rounded-2xl bg-white/90 py-2 text-sm font-bold text-foreground hover:bg-white transition-colors"
          >
            Đổi ảnh
          </button>
        </div>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files?.[0])} />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        'w-full rounded-3xl border-2 border-dashed bg-card aspect-[3/4] flex flex-col items-center justify-center gap-4 transition-all cursor-pointer',
        isDragging
          ? 'border-primary bg-primary/5 scale-[1.02]'
          : 'border-border hover:border-primary/40 hover:bg-primary/3'
      )}
    >
      <div className={cn('rounded-2xl p-4 transition-transform', accentClass)}>
        {icon}
      </div>
      <div className="text-center px-4">
        <p className="font-black text-foreground">{label}</p>
        <p className="text-sm text-muted-foreground mt-1">{sublabel}</p>
      </div>
      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
        <ImagePlus className="h-3 w-3" />
        PNG · JPG · WEBP
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files?.[0])} />
    </button>
  );
}

// ─── Score meter ─────────────────────────────────────────────────────────────
function ScoreMeter({ score }: { score: number }) {
  const { label, color } = scoreLabel(score);
  const pct = (score / 10) * 100;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-end justify-between mb-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Điểm phù hợp</p>
          <p className={cn('text-4xl font-black mt-1 tabular-nums', color)}>
            {score.toFixed(1)}
            <span className="text-lg text-muted-foreground">/10</span>
          </p>
        </div>
        <p className={cn('text-sm font-black', color)}>{label}</p>
      </div>

      {/* Bar */}
      <div className="h-3 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-1000"
          style={{
            width: `${pct}%`,
            background:
              pct >= 85
                ? 'linear-gradient(90deg, #10b981, #34d399)'
                : pct >= 70
                  ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                  : 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--accent)))',
          }}
        />
      </div>

      {/* Tick marks */}
      <div className="flex justify-between mt-1.5 px-0.5">
        {[0, 2, 4, 6, 8, 10].map(n => (
          <span key={n} className="text-[9px] text-muted-foreground font-bold">{n}</span>
        ))}
      </div>
    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────
type Step = 'upload' | 'analyzing' | 'result';

export default function TryOnPage() {
  const [step, setStep] = useState<Step>('upload');
  const [personImage, setPersonImage] = useState<string | null>(null);
  const [clothingImage, setClothingImage] = useState<string | null>(null);
  const [additionalContext, setAdditionalContext] = useState('');
  const [result, setResult] = useState('');
  const [score, setScore] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const { toast } = useToast();
  const resultRef = useRef<HTMLDivElement>(null);

  const canAnalyze = !!personImage && !!clothingImage;

  async function generateTryOnImage() {
    setImageLoading(true);
    setGeneratedImage(null);
    try {
      const res = await fetch('/api/tryon-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personImageUri: personImage,
          clothingImageUri: clothingImage,
          garmentDescription: additionalContext.trim() || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.imageUri) setGeneratedImage(data.imageUri);
      }
    } catch {
      // Silent failure — text analysis still shows
    } finally {
      setImageLoading(false);
    }
  }

  async function handleAnalyze() {
    if (!canAnalyze) return;
    setStep('analyzing');
    setResult('');
    setScore(null);
    setGeneratedImage(null);

    // Fire image generation in parallel (does not block text streaming)
    generateTryOnImage();

    try {
      const res = await fetch('/api/tryon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personImageUri: personImage,
          clothingImageUri: clothingImage,
          additionalContext: additionalContext.trim() || undefined,
        }),
      });

      if (!res.body) throw new Error('Không thể khởi tạo luồng dữ liệu.');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';
      let resultStarted = false;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const rawChunk = decoder.decode(value, { stream: true });
        for (const line of rawChunk.split('\n')) {
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.substring(6).trim();
          if (!jsonStr) continue;
          try {
            const data = JSON.parse(jsonStr);
            if (data.chunk) {
              if (!resultStarted) {
                setStep('result');
                resultStarted = true;
              }
              accumulated += data.chunk;
              setResult(accumulated);

              const parsedScore = parseScore(accumulated);
              if (parsedScore !== null) setScore(parsedScore);

              resultRef.current?.scrollTo({ top: resultRef.current.scrollHeight, behavior: 'smooth' });
            } else if (data.error) {
              throw new Error(data.error);
            }
          } catch (e) {
            if (e instanceof SyntaxError) continue;
            throw e;
          }
        }
      }

      if (!resultStarted) setStep('upload');
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Lỗi phân tích',
        description: err.message || 'Đã có lỗi xảy ra.',
      });
      setStep('upload');
    }
  }

  function handleReset() {
    setStep('upload');
    setResult('');
    setScore(null);
    setPersonImage(null);
    setClothingImage(null);
    setAdditionalContext('');
    setGeneratedImage(null);
    setImageLoading(false);
  }

  function handleRetry() {
    setStep('analyzing');
    setResult('');
    setScore(null);
    handleAnalyze();
  }

  function handleCopy() {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const isAnalyzing = step === 'analyzing';

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="flex-grow container mx-auto max-w-5xl px-4 py-8">
        {/* Top bar */}
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={step === 'upload' ? undefined : handleReset}
            className="flex items-center text-sm font-bold text-muted-foreground transition-colors hover:text-primary"
          >
            {step !== 'upload' ? (
              <><ArrowLeft className="mr-2 h-4 w-4" /> Thử lại từ đầu</>
            ) : (
              <Link href="/" className="flex items-center">
                <ArrowLeft className="mr-2 h-4 w-4" /> Quay lại trang chủ
              </Link>
            )}
          </button>

          <div className="flex items-center gap-2 rounded-full bg-accent/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-accent">
            <Shirt className="h-3 w-3" />
            Fashion Try-On AI
          </div>
        </div>

        {/* Hero title */}
        {step === 'upload' && (
          <div className="mb-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-accent to-primary shadow-lg">
              <Shirt className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-black italic text-foreground">Fashion Try-On ảo</h1>
            <p className="mt-2 font-medium text-muted-foreground max-w-md mx-auto">
              Upload ảnh của bạn và trang phục muốn thử — GustoBots sẽ phân tích độ phù hợp và hoàn thiện look
            </p>
          </div>
        )}

        {/* ── Upload step ─────────────────────────────────────────────────── */}
        {step === 'upload' && (
          <div className="animate-in fade-in duration-500">
            {/* Image panels */}
            <div className="grid gap-4 sm:grid-cols-2 mb-6">
              <div className="space-y-2">
                <p className="text-center text-xs font-black uppercase tracking-widest text-muted-foreground">
                  Ảnh của bạn
                </p>
                <DropZone
                  label="Upload ảnh người mặc"
                  sublabel="Ảnh toàn thân hoặc nửa người rõ nét"
                  icon={<User className="h-8 w-8 text-primary" />}
                  accentClass="bg-primary/10"
                  value={personImage}
                  onChange={setPersonImage}
                  onClear={() => setPersonImage(null)}
                />
              </div>

              <div className="space-y-2">
                <p className="text-center text-xs font-black uppercase tracking-widest text-muted-foreground">
                  Trang phục muốn thử
                </p>
                <DropZone
                  label="Upload ảnh trang phục"
                  sublabel="Ảnh sản phẩm hoặc lookbook rõ màu sắc"
                  icon={<Shirt className="h-8 w-8 text-accent" />}
                  accentClass="bg-accent/10"
                  value={clothingImage}
                  onChange={setClothingImage}
                  onClear={() => setClothingImage(null)}
                />
              </div>
            </div>

            {/* Optional context */}
            <div className="mb-6 rounded-3xl border border-border bg-card p-4 shadow-sm">
              <p className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2">
                Ghi chú thêm (tuỳ chọn)
              </p>
              <Textarea
                placeholder="VD: Tôi cao 1m62, thường mặc size S. Muốn mặc đi dự tiệc sinh nhật..."
                value={additionalContext}
                onChange={e => setAdditionalContext(e.target.value)}
                rows={2}
                className="rounded-2xl resize-none border-border"
              />
            </div>

            {/* Analyze button */}
            <Button
              onClick={handleAnalyze}
              disabled={!canAnalyze}
              size="lg"
              className={cn(
                'w-full rounded-2xl text-base font-black shadow-lg transition-all',
                canAnalyze
                  ? 'bg-gradient-to-r from-accent to-primary text-white hover:opacity-90 hover:scale-[1.02] active:scale-[0.98]'
                  : 'opacity-40 cursor-not-allowed'
              )}
            >
              <Sparkles className="mr-2 h-5 w-5" />
              {canAnalyze ? 'Thử đồ ngay' : 'Upload đủ 2 ảnh để bắt đầu'}
            </Button>

            {/* Tips */}
            <div className="mt-6 grid gap-3 sm:grid-cols-3 text-center">
              {[
                { icon: '📸', title: 'Ảnh rõ nét', desc: 'Ảnh người mặc nên toàn thân, ánh sáng tốt' },
                { icon: '👗', title: 'Ảnh trang phục', desc: 'Ảnh sản phẩm, lookbook, hoặc mẫu runway' },
                { icon: '✨', title: 'AI phân tích', desc: 'Chấm điểm phù hợp + gợi ý hoàn thiện look' },
              ].map(tip => (
                <div key={tip.title} className="rounded-2xl border border-border bg-card/60 p-4">
                  <div className="text-2xl mb-2">{tip.icon}</div>
                  <p className="text-xs font-black text-foreground">{tip.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{tip.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Analyzing (loading) ──────────────────────────────────────────── */}
        {step === 'analyzing' && (
          <div className="animate-in fade-in duration-300">
            {/* Thumbnail preview */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-center text-xs font-black uppercase tracking-widest text-muted-foreground">Ảnh của bạn</p>
                <div className="relative rounded-3xl overflow-hidden aspect-[3/4] border border-border shadow-sm">
                  {personImage && <Image src={personImage} alt="Ảnh người mặc" fill className="object-cover" />}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-center text-xs font-black uppercase tracking-widest text-muted-foreground">Trang phục</p>
                <div className="relative rounded-3xl overflow-hidden aspect-[3/4] border border-border shadow-sm">
                  {clothingImage && <Image src={clothingImage} alt="Trang phục" fill className="object-cover" />}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card p-12 text-center shadow-sm">
              <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
              <p className="text-lg font-black text-foreground italic">GustoBots đang phân tích...</p>
              <p className="text-sm text-muted-foreground mt-2">Đang đánh giá màu sắc, kiểu dáng và độ tương thích</p>
            </div>
          </div>
        )}

        {/* ── Result ──────────────────────────────────────────────────────── */}
        {step === 'result' && (
          <div className="animate-in fade-in duration-500">
            <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
              {/* Left: image thumbnails + score */}
              <div className="space-y-4">
                {/* Thumbnails */}
                <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground text-center">Bạn</p>
                    <div className="relative rounded-2xl overflow-hidden aspect-[3/4] border border-border shadow-sm">
                      {personImage && <Image src={personImage} alt="Ảnh người mặc" fill className="object-cover" />}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground text-center">Trang phục</p>
                    <div className="relative rounded-2xl overflow-hidden aspect-[3/4] border border-border shadow-sm">
                      {clothingImage && <Image src={clothingImage} alt="Trang phục" fill className="object-cover" />}
                    </div>
                  </div>
                </div>

                {/* Generated try-on image */}
                {(imageLoading || generatedImage) && (
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground text-center">
                      Ảnh thử đồ AI
                    </p>
                    <div className="relative rounded-2xl overflow-hidden aspect-[3/4] border-2 border-primary/30 shadow-md bg-card">
                      {generatedImage ? (
                        <Image src={generatedImage} alt="Kết quả thử đồ AI" fill className="object-cover" />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                          <Loader2 className="h-8 w-8 animate-spin text-primary" />
                          <p className="text-xs font-bold text-center px-4">Đang ghép ảnh AI<br />(~1 phút)</p>
                        </div>
                      )}
                      {generatedImage && (
                        <div className="absolute top-2 left-2 rounded-full bg-primary px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-white shadow">
                          AI Generated
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Score meter (shown after parsing) */}
                {score !== null && <ScoreMeter score={score} />}

                {/* Actions */}
                {!isAnalyzing && result && (
                  <div className="space-y-2">
                    <Button variant="outline" onClick={handleCopy} className="w-full rounded-2xl gap-2">
                      {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                      {copied ? 'Đã sao chép' : 'Sao chép kết quả'}
                    </Button>
                    <Button variant="outline" onClick={handleRetry} className="w-full rounded-2xl gap-2">
                      <RotateCcw className="h-4 w-4" />
                      Phân tích lại
                    </Button>
                    <Button onClick={handleReset} className="w-full rounded-2xl gap-2 bg-accent hover:bg-accent/90">
                      <Shirt className="h-4 w-4" />
                      Thử đồ mới
                    </Button>
                    <Link href="/assistant" className="block">
                      <Button variant="outline" className="w-full rounded-2xl gap-2">
                        <Sparkles className="h-4 w-4" />
                        Hỏi GustoBots thêm
                      </Button>
                    </Link>
                  </div>
                )}
              </div>

              {/* Right: streaming result */}
              <div className="min-w-0">
                <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
                  {/* Header */}
                  <div className="border-b border-border bg-accent/5 px-6 py-4 flex items-center gap-3">
                    <div className="rounded-xl bg-accent p-2 shadow-sm">
                      <Sparkles className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <p className="font-black text-foreground">Kết quả thử đồ ảo</p>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        GustoBots Fashion AI
                      </p>
                    </div>
                    {isAnalyzing && (
                      <div className="ml-auto flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-accent" />
                        <span className="text-xs font-bold italic text-muted-foreground">Đang phân tích...</span>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div
                    ref={resultRef}
                    className="p-6 md:p-8 min-h-[400px] max-h-[70vh] overflow-y-auto"
                  >
                    {result ? (
                      <MarkdownMessage content={result} role="model" />
                    ) : (
                      <div className="flex items-center gap-3 text-muted-foreground py-16 justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-accent" />
                        <span className="text-sm font-bold italic">Đang tạo kết quả...</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
