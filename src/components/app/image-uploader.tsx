
"use client";

import { useState, useRef, type DragEvent, useEffect } from 'react';
import { Loader2, Sparkles, ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type ImageUploaderProps = {
  onImageUpload: (dataUri: string) => void;
};

const fileToDataUri = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function ImageUploader({ onImageUpload }: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading]   = useState(false);
  const [mounted, setMounted]       = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => { setMounted(true); }, []);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ variant: 'destructive', title: 'Định dạng không hợp lệ', description: 'Vui lòng tải lên một tệp hình ảnh.' });
      return;
    }
    setIsLoading(true);
    try {
      const dataUri = await fileToDataUri(file);
      onImageUpload(dataUri);
    } catch {
      toast({ variant: 'destructive', title: 'Lỗi đọc tệp', description: 'Đã xảy ra lỗi khi xử lý hình ảnh.' });
      setIsLoading(false);
    }
  };

  const handleDragOver  = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
  const handleDrop      = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); handleFile(e.dataTransfer.files[0]); };

  if (!mounted) return null;

  return (
    <div
      className={cn(
        'relative group cursor-pointer select-none transition-all duration-300',
        isDragging && 'scale-[1.02]'
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      {/* Animated gradient border */}
      <div
        className={cn(
          'absolute -inset-[2px] rounded-[2rem] transition-opacity duration-300',
          isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        )}
        style={{
          background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)), hsl(var(--primary)))',
          backgroundSize: '200% 200%',
          animation: 'gradient-shift 3s ease infinite',
        }}
      />

      {/* Card body */}
      <div
        className={cn(
          'relative rounded-[2rem] border-2 border-dashed transition-all duration-300 overflow-hidden',
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-border bg-card group-hover:border-primary/40 group-hover:bg-primary/3'
        )}
      >
        {/* Background glow */}
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-500 pointer-events-none',
            isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          )}
          style={{ background: 'radial-gradient(circle at 50% 30%, hsl(var(--primary)/0.08) 0%, transparent 65%)' }}
        />

        <div className="relative flex flex-col items-center justify-center gap-8 px-12 py-16 text-center">
          {/* Icon */}
          <div className="relative">
            <div
              className={cn(
                'w-24 h-24 rounded-[1.8rem] flex items-center justify-center shadow-xl transition-transform duration-300',
                isDragging ? 'scale-110' : 'group-hover:scale-105 group-hover:-rotate-3'
              )}
              style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))' }}
            >
              {isLoading
                ? <Loader2 className="h-10 w-10 text-white animate-spin" />
                : <ImagePlus className="h-10 w-10 text-white" />
              }
            </div>
            {/* Floating sparkles */}
            {!isLoading && (
              <>
                <Sparkles className="absolute -top-2 -right-2 h-5 w-5 text-primary animate-float opacity-70" style={{ animationDelay: '0.3s' }} />
                <Sparkles className="absolute -bottom-1 -left-2 h-4 w-4 text-accent animate-float opacity-50" style={{ animationDelay: '1s' }} />
              </>
            )}
          </div>

          {/* Text */}
          <div className="space-y-3">
            <h3 className="text-2xl font-black italic tracking-tight text-foreground">
              {isDragging ? 'Thả ảnh vào đây!' : 'Kéo & thả hình ảnh'}
            </h3>
            <p className="text-sm text-muted-foreground font-medium">
              hoặc nhấn để chọn từ thiết bị của bạn
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              {['🍜 Món ăn', '👗 Trang phục', '🌸 Phong cách'].map((tag) => (
                <span key={tag} className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*"
            onChange={(e) => handleFile(e.target.files?.[0])}
            disabled={isLoading}
          />

          <Button
            disabled={isLoading}
            size="lg"
            className="rounded-2xl px-10 font-black shadow-lg text-sm gap-3 bg-gradient-to-r from-primary to-accent text-white border-none hover:opacity-90 hover:scale-105 active:scale-95 transition-all"
            onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
          >
            {isLoading ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Đang xử lý...</>
            ) : (
              <><Sparkles className="h-4 w-4" /> Chọn hình ảnh</>
            )}
          </Button>

          <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">
            PNG · JPG · WEBP · GIF
          </p>
        </div>
      </div>
    </div>
  );
}
