"use client";

import { useState, useEffect, useCallback } from 'react';
import { generateImageCaption, GenerateImageCaptionOutput } from '@/ai/flows/generate-image-caption';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '../ui/skeleton';
import { Quote, Hash, RefreshCcw, AlertTriangle, Copy, Check } from 'lucide-react';
import { Button } from '../ui/button';
import FacebookShare from './facebook-share-panel';

type CaptionTabProps = {
  imageDataUri: string;
};

export default function CaptionTab({ imageDataUri }: CaptionTabProps) {
  const [result, setResult] = useState<GenerateImageCaptionOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedHashtags, setCopiedHashtags] = useState(false);
  const { toast } = useToast();

  const getCaption = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setCopiedCaption(false);
    setCopiedHashtags(false);
    try {
      const output = await generateImageCaption({ photoDataUri: imageDataUri });
      setResult(output);
    } catch (err: any) {
      console.error("Failed to generate caption:", err);
      const errorText = String(err?.message || '');
      const normalizedError = errorText.toLowerCase();
      const isQuotaError =
        normalizedError.includes('429') ||
        normalizedError.includes('quota') ||
        normalizedError.includes('resource_exhausted');
      const errorMsg = isQuotaError
        ? 'Hệ thống AI đang tạm chạm giới hạn yêu cầu. Vui lòng thử lại sau ít phút.'
        : 'Không thể tạo chú thích cho ảnh này.';

      setError(errorMsg);
      toast({
        variant: 'destructive',
        title: isQuotaError ? 'Giới hạn yêu cầu' : 'Lỗi hệ thống',
        description: errorMsg,
      });
    } finally {
      setIsLoading(false);
    }
  }, [imageDataUri, toast]);

  const handleCopyCaption = useCallback(async () => {
    if (result?.caption) {
      await navigator.clipboard.writeText(result.caption);
      setCopiedCaption(true);
      toast({
        title: "Đã sao chép",
        description: "Chú thích đã được sao chép vào clipboard",
      });
      setTimeout(() => setCopiedCaption(false), 2000);
    }
  }, [result?.caption, toast]);

  const handleCopyHashtags = useCallback(async () => {
    if (result?.hashtags) {
      const hashtagsText = result.hashtags;
      if (hashtagsText) {
        await navigator.clipboard.writeText(hashtagsText);
        setCopiedHashtags(true);
        toast({
          title: "Đã sao chép",
          description: "Hashtags đã được sao chép vào clipboard",
        });
        setTimeout(() => setCopiedHashtags(false), 2000);
      }
    }
  }, [result?.hashtags, toast]);

  useEffect(() => {
    getCaption();
  }, [getCaption]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-12 w-3/4 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-destructive/5 rounded-xl border border-destructive/20 text-center space-y-4">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <p className="text-sm font-medium text-destructive">{error}</p>
        <Button variant="outline" size="sm" onClick={getCaption} className="gap-2">
          <RefreshCcw className="h-4 w-4" />
          Thử lại
        </Button>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="text-center p-8 border border-dashed rounded-xl">
        <p className="text-muted-foreground text-sm">Không có chú thích nào được tạo.</p>
        <Button variant="link" onClick={getCaption}>Thử lại</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="group">
        <h3 className="font-semibold text-base flex items-center mb-3 text-primary">
          <Quote className="h-5 w-5 mr-2" />
          Chú thích gợi ý
        </h3>
        <div className="relative">
          <div className="bg-gradient-to-br from-primary/5 to-transparent border-l-4 border-primary/50 p-5 rounded-xl shadow-sm transition-all hover:shadow-md hover:border-primary">
            <p className="italic leading-relaxed text-base text-foreground/90">"{result.caption}"</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopyCaption}
            className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity gap-2"
          >
            {copiedCaption ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
            {copiedCaption ? "Đã sao chép" : "Sao chép"}
          </Button>
        </div>
      </div>

      <div className="group">
        <h3 className="font-semibold text-base flex items-center mb-3 text-primary">
          <Hash className="h-5 w-5 mr-2" />
          Hashtags
        </h3>
        <div className="relative">
          <div className="flex flex-wrap gap-2 p-4 bg-secondary/30 border border-primary/10 rounded-xl">
            {result.hashtags.split(/\s+/).filter(tag => tag.length > 0).map((tag, idx) => (
              <span key={idx} className="inline-block px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium hover:bg-primary/20 transition-colors">
                {tag}
              </span>
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopyHashtags}
            className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity gap-2"
          >
            {copiedHashtags ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
            {copiedHashtags ? "Đã sao chép" : "Sao chép"}
          </Button>
        </div>
      </div>

      <FacebookShare
        caption={result.caption}
        hashtags={result.hashtags}
        imageDataUri={imageDataUri}
      />

      <div className="flex justify-between items-center pt-4 border-t border-primary/10">
        <p className="text-xs text-muted-foreground italic">💡 Gợi ý: Nhấn "Làm mới" để tạo chú thích khác với style mới</p>
        <Button
          variant="ghost"
          size="sm"
          onClick={getCaption}
          className="text-xs text-muted-foreground hover:text-primary gap-1"
        >
          <RefreshCcw className="h-3 w-3" /> Làm mới
        </Button>
      </div>
    </div>
  );
}
