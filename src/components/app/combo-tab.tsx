'use client';

import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Sparkles, RefreshCcw, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import MarkdownMessage from './markdown-message';

type ComboTabProps = {
  imageDataUri: string;
};

export default function ComboTab({ imageDataUri }: ComboTabProps) {
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const getCombo = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setContent('');

    try {
      const response = await fetch('/api/combo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoDataUri: imageDataUri }),
      });

      if (!response.body) throw new Error('Không thể kết nối.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.substring(6).trim();
            if (!jsonStr) continue;
            try {
              const data = JSON.parse(jsonStr);
              if (data.chunk) {
                accumulated += data.chunk;
                setContent(accumulated);
              } else if (data.error) {
                throw new Error(data.error);
              }
            } catch (e: any) {
              if (e instanceof SyntaxError) continue;
              throw e;
            }
          }
        }
      }
    } catch (err: any) {
      const isQuota = err.message?.includes('429') || err.message?.includes('quá tải');
      const msg = isQuota
        ? 'Hệ thống đang quá tải. Vui lòng thử lại sau ít phút.'
        : 'Không thể tạo Combo. Vui lòng thử lại.';
      setError(msg);
      toast({ variant: 'destructive', title: 'Lỗi Combo', description: msg });
    } finally {
      setIsLoading(false);
    }
  }, [imageDataUri, toast]);

  useEffect(() => {
    getCombo();
  }, [getCombo]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 space-y-6">
        <div className="relative">
          <div className="h-20 w-20 rounded-full bg-gradient-to-br from-orange-400 via-primary to-purple-500 opacity-20 animate-ping absolute inset-0" />
          <div className="relative h-20 w-20 rounded-full bg-gradient-to-br from-orange-400 via-primary to-purple-500 flex items-center justify-center shadow-2xl">
            <Sparkles className="h-8 w-8 text-white animate-pulse" />
          </div>
        </div>
        <div className="text-center space-y-2">
          <p className="font-black text-base text-foreground italic">GustoBots đang tạo Combo...</p>
          <p className="text-xs text-muted-foreground">Đang kết hợp Ẩm thực × Thời trang cho bạn</p>
        </div>
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="h-2 w-2 rounded-full bg-primary animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-destructive/5 rounded-xl border border-destructive/20 text-center space-y-4">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <p className="text-sm font-medium text-destructive">{error}</p>
        <Button variant="outline" size="sm" onClick={getCombo} className="gap-2">
          <RefreshCcw className="h-4 w-4" />
          Thử lại
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Badge độc quyền */}
      <div className="flex items-center justify-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-orange-500/10 via-primary/10 to-purple-500/10 border border-primary/20 shadow-sm">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">Tính năng độc quyền GustoBots</span>
          <Sparkles className="h-3.5 w-3.5 text-primary" />
        </div>
      </div>

      {/* Nội dung streaming */}
      <div className="relative rounded-2xl overflow-hidden border border-primary/10 shadow-lg">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 via-transparent to-purple-500/5 pointer-events-none" />
        <div className="relative p-5 text-sm leading-relaxed">
          {content ? (
            <div className="prose prose-sm max-w-none">
              <MarkdownMessage content={content} role="model" />
            </div>
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-xs italic">Đang tạo nội dung...</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      {!isLoading && content && (
        <div className="flex justify-between items-center pt-2 border-t border-primary/10">
          <p className="text-[10px] text-muted-foreground italic">
            💡 Combo độc quyền: Ẩm thực × Thời trang — chỉ có tại GustoBots
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={getCombo}
            className="text-xs text-muted-foreground hover:text-primary gap-1"
          >
            <RefreshCcw className="h-3 w-3" /> Tạo lại
          </Button>
        </div>
      )}
    </div>
  );
}
