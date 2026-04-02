'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronRight,
  Copy,
  Loader2,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Utensils,
} from 'lucide-react';

import MarkdownMessage from '@/components/app/markdown-message';
import Header from '@/components/app/header';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type Mode = 'weekly' | 'event';
type Step = 'select' | 'form' | 'result';

// ─── Toggle button group ────────────────────────────────────────────────────
function ToggleGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map(opt => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-sm font-bold transition-all',
              value === opt
                ? 'border-primary bg-primary text-primary-foreground shadow-md'
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────
export default function MenuPage() {
  const [step, setStep] = useState<Step>('select');
  const [mode, setMode] = useState<Mode | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const resultRef = useRef<HTMLDivElement>(null);

  // ── Weekly form state ──
  const [numPeople, setNumPeople] = useState('4');
  const [numPeopleCustom, setNumPeopleCustom] = useState('');
  const [cuisineStyle, setCuisineStyle] = useState('Truyền thống');
  const [budgetLevel, setBudgetLevel] = useState('Trung bình');
  const [weeklyNotes, setWeeklyNotes] = useState('');

  // ── Event form state ──
  const [eventType, setEventType] = useState('Sinh nhật');
  const [numGuests, setNumGuests] = useState('20–50');
  const [numGuestsCustom, setNumGuestsCustom] = useState('');
  const [region, setRegion] = useState('Miền Nam');
  const [eventBudget, setEventBudget] = useState('');
  const [eventNotes, setEventNotes] = useState('');

  const resolvedNumPeople = numPeople === 'Tùy chỉnh' ? numPeopleCustom || '4' : numPeople;
  const resolvedNumGuests = numGuests === 'Tùy chỉnh' ? numGuestsCustom || '20' : numGuests;

  function handleSelectMode(m: Mode) {
    setMode(m);
    setStep('form');
  }

  async function handleGenerate() {
    setIsGenerating(true);
    setResult('');
    setStep('result');

    const params =
      mode === 'weekly'
        ? {
            numberOfPeople: resolvedNumPeople,
            cuisineStyle,
            budgetLevel,
            notes: weeklyNotes,
          }
        : {
            eventType,
            numberOfGuests: resolvedNumGuests,
            budget: eventBudget,
            region,
            notes: eventNotes,
          };

    try {
      const res = await fetch('/api/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, params }),
      });

      if (!res.body) throw new Error('Không thể khởi tạo luồng dữ liệu.');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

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
              accumulated += data.chunk;
              setResult(accumulated);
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
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Lỗi tạo thực đơn',
        description: err.message || 'Đã có lỗi xảy ra.',
      });
      setStep('form');
    } finally {
      setIsGenerating(false);
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleRegenerate() {
    handleGenerate();
  }

  function handleNewMenu() {
    setStep('select');
    setMode(null);
    setResult('');
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="flex-grow container mx-auto max-w-4xl px-4 py-8">
        {/* Back link */}
        <div className="mb-6 flex items-center justify-between">
          {step === 'select' ? (
            <Link
              href="/"
              className="flex items-center text-sm font-bold text-muted-foreground transition-colors hover:text-primary"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Quay lại trang chủ
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => (step === 'result' && !isGenerating ? setStep('form') : setStep('select'))}
              className="flex items-center text-sm font-bold text-muted-foreground transition-colors hover:text-primary"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              {step === 'result' ? 'Quay lại chỉnh sửa' : 'Chọn lại loại thực đơn'}
            </button>
          )}

          <div className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-primary">
            <Utensils className="h-3 w-3" />
            Thực đơn AI
          </div>
        </div>

        {/* ── STEP 1: Select mode ──────────────────────────────────────────── */}
        {step === 'select' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-10 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-accent shadow-lg">
                <Sparkles className="h-8 w-8 text-white" />
              </div>
              <h1 className="text-3xl font-black italic text-foreground">Thực đơn thông minh</h1>
              <p className="mt-2 text-muted-foreground font-medium">
                GustoBots lên thực đơn đầy đủ — từ bữa cơm tuần đến tiệc lớn
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              {/* Weekly card */}
              <button
                type="button"
                onClick={() => handleSelectMode('weekly')}
                className="group relative overflow-hidden rounded-3xl border-2 border-border bg-card p-8 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <div className="relative">
                  <div className="mb-5 inline-flex rounded-2xl bg-primary/10 p-3.5 text-primary">
                    <CalendarDays className="h-7 w-7" />
                  </div>
                  <h2 className="text-xl font-black text-foreground">Thực đơn tuần</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Lên kế hoạch bữa ăn 7 ngày đầy đủ sáng–trưa–tối kèm danh sách đi chợ và mẹo chuẩn bị.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {['4 người', 'Truyền thống', 'Trung bình'].map(tag => (
                      <span
                        key={tag}
                        className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 flex items-center text-sm font-bold text-primary">
                    Bắt đầu <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </button>

              {/* Event card */}
              <button
                type="button"
                onClick={() => handleSelectMode('event')}
                className="group relative overflow-hidden rounded-3xl border-2 border-border bg-card p-8 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-accent/40 hover:shadow-xl"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <div className="relative">
                  <div className="mb-5 inline-flex rounded-2xl bg-accent/10 p-3.5 text-accent">
                    <PartyPopper className="h-7 w-7" />
                  </div>
                  <h2 className="text-xl font-black text-foreground">Thực đơn sự kiện</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Tạo thực đơn tiệc hoàn chỉnh — khai vị, món chính, tráng miệng cùng lịch chuẩn bị chi tiết.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {['Sinh nhật', 'Đám giỗ', 'Tiệc Tết'].map(tag => (
                      <span
                        key={tag}
                        className="rounded-full bg-accent/10 px-3 py-1 text-[11px] font-bold text-accent"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 flex items-center text-sm font-bold text-accent">
                    Bắt đầu <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: Form ─────────────────────────────────────────────────── */}
        {step === 'form' && mode === 'weekly' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-2xl bg-primary/10 p-2.5 text-primary">
                <CalendarDays className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-foreground">Thực đơn tuần</h2>
                <p className="text-sm text-muted-foreground">Điều chỉnh theo nhu cầu gia đình bạn</p>
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card p-6 md:p-8 shadow-sm space-y-7">
              <ToggleGroup
                label="Số người ăn"
                options={['2', '4', '6', 'Tùy chỉnh']}
                value={numPeople}
                onChange={setNumPeople}
              />
              {numPeople === 'Tùy chỉnh' && (
                <Input
                  type="number"
                  min={1}
                  placeholder="Nhập số người..."
                  value={numPeopleCustom}
                  onChange={e => setNumPeopleCustom(e.target.value)}
                  className="max-w-xs rounded-2xl"
                />
              )}

              <ToggleGroup
                label="Phong cách ẩm thực"
                options={['Truyền thống', 'Hiện đại', 'Fusion', 'Chay']}
                value={cuisineStyle}
                onChange={setCuisineStyle}
              />

              <ToggleGroup
                label="Ngân sách"
                options={['Tiết kiệm', 'Trung bình', 'Cao cấp']}
                value={budgetLevel}
                onChange={setBudgetLevel}
              />

              <div className="space-y-2">
                <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                  Yêu cầu đặc biệt (tuỳ chọn)
                </p>
                <Textarea
                  placeholder="VD: Không ăn hải sản, có người ăn chay một ngày, thích món miền Trung..."
                  value={weeklyNotes}
                  onChange={e => setWeeklyNotes(e.target.value)}
                  rows={3}
                  className="rounded-2xl resize-none"
                />
              </div>

              <Button
                onClick={handleGenerate}
                className="w-full rounded-2xl h-13 text-base font-black shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-transform bg-primary hover:bg-primary/90"
                size="lg"
              >
                <Sparkles className="mr-2 h-5 w-5" />
                Tạo thực đơn tuần
              </Button>
            </div>
          </div>
        )}

        {step === 'form' && mode === 'event' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-2xl bg-accent/10 p-2.5 text-accent">
                <PartyPopper className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-foreground">Thực đơn sự kiện</h2>
                <p className="text-sm text-muted-foreground">Tiệc hoàn hảo bắt đầu từ thực đơn chuẩn</p>
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card p-6 md:p-8 shadow-sm space-y-7">
              <ToggleGroup
                label="Loại sự kiện"
                options={['Sinh nhật', 'Đám giỗ', 'Tiệc Tết', 'Tiệc cưới', 'Tiệc bạn bè', 'Hội nghị']}
                value={eventType}
                onChange={setEventType}
              />

              <ToggleGroup
                label="Số khách"
                options={['10–20', '20–50', '50–100', 'Tùy chỉnh']}
                value={numGuests}
                onChange={setNumGuests}
              />
              {numGuests === 'Tùy chỉnh' && (
                <Input
                  placeholder="VD: 200 khách..."
                  value={numGuestsCustom}
                  onChange={e => setNumGuestsCustom(e.target.value)}
                  className="max-w-xs rounded-2xl"
                />
              )}

              <ToggleGroup
                label="Phong cách vùng miền"
                options={['Miền Bắc', 'Miền Trung', 'Miền Nam', 'Kết hợp']}
                value={region}
                onChange={setRegion}
              />

              <div className="space-y-2">
                <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                  Ngân sách dự kiến (tuỳ chọn)
                </p>
                <Input
                  placeholder="VD: 5 triệu, 50k/người..."
                  value={eventBudget}
                  onChange={e => setEventBudget(e.target.value)}
                  className="rounded-2xl"
                />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                  Yêu cầu đặc biệt (tuỳ chọn)
                </p>
                <Textarea
                  placeholder="VD: Có khách cao tuổi, cần ít cay, muốn có món đặc sản địa phương..."
                  value={eventNotes}
                  onChange={e => setEventNotes(e.target.value)}
                  rows={3}
                  className="rounded-2xl resize-none"
                />
              </div>

              <Button
                onClick={handleGenerate}
                className="w-full rounded-2xl h-13 text-base font-black shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-transform bg-accent hover:bg-accent/90"
                size="lg"
              >
                <Sparkles className="mr-2 h-5 w-5" />
                Tạo thực đơn sự kiện
              </Button>
            </div>
          </div>
        )}

        {/* ── STEP 3: Result ───────────────────────────────────────────────── */}
        {step === 'result' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Summary pill */}
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <div
                className={cn(
                  'flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-black uppercase tracking-wider',
                  mode === 'weekly'
                    ? 'bg-primary/10 text-primary'
                    : 'bg-accent/10 text-accent'
                )}
              >
                {mode === 'weekly' ? (
                  <><CalendarDays className="h-3.5 w-3.5" /> Thực đơn tuần · {resolvedNumPeople} người · {cuisineStyle}</>
                ) : (
                  <><PartyPopper className="h-3.5 w-3.5" /> {eventType} · {resolvedNumGuests} khách · {region}</>
                )}
              </div>

              {!isGenerating && result && (
                <div className="ml-auto flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopy}
                    className="rounded-full gap-2"
                  >
                    {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Đã sao chép' : 'Sao chép'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRegenerate}
                    className="rounded-full gap-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Tạo lại
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleNewMenu}
                    className="rounded-full gap-2 bg-primary hover:bg-primary/90"
                  >
                    <Sparkles className="h-4 w-4" />
                    Thực đơn mới
                  </Button>
                </div>
              )}
            </div>

            {/* Result card */}
            <div
              ref={resultRef}
              className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden"
            >
              {/* Card header */}
              <div className="border-b border-border bg-primary/5 px-6 py-4 flex items-center gap-3">
                <div className="rounded-xl bg-primary p-2 shadow-sm">
                  <Sparkles className="h-4 w-4 text-primary-foreground" />
                </div>
                <div>
                  <p className="font-black text-foreground">
                    {mode === 'weekly' ? 'Thực đơn tuần của bạn' : 'Thực đơn sự kiện của bạn'}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    Powered by Gemini 2.5 Flash
                  </p>
                </div>
                {isGenerating && (
                  <div className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-xs font-bold italic">Đang tạo thực đơn...</span>
                  </div>
                )}
              </div>

              {/* Streaming content */}
              <div className="p-6 md:p-8 min-h-[300px]">
                {result ? (
                  <MarkdownMessage content={result} role="model" />
                ) : (
                  <div className="flex items-center gap-3 text-muted-foreground py-12 justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <span className="text-sm font-bold italic">GustoBots đang lên thực đơn cho bạn...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom actions (visible after completion) */}
            {!isGenerating && result && (
              <div className="mt-6 flex flex-wrap justify-center gap-3 animate-in fade-in duration-500">
                <Button variant="outline" onClick={handleCopy} className="rounded-full gap-2">
                  {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Đã sao chép' : 'Sao chép thực đơn'}
                </Button>
                <Button variant="outline" onClick={handleRegenerate} className="rounded-full gap-2">
                  <RotateCcw className="h-4 w-4" />
                  Tạo lại
                </Button>
                <Button onClick={handleNewMenu} className="rounded-full gap-2 bg-primary hover:bg-primary/90">
                  <Sparkles className="h-4 w-4" />
                  Thực đơn mới
                </Button>
                <Link href="/assistant">
                  <Button variant="outline" className="rounded-full gap-2">
                    <Utensils className="h-4 w-4" />
                    Hỏi GustoBots thêm
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
