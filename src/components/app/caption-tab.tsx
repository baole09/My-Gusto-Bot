"use client";

import { useState, useEffect, useCallback } from 'react';
import { generateImageCaption, GenerateImageCaptionOutput } from '@/ai/flows/generate-image-caption';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '../ui/skeleton';
import { Quote, Hash, RefreshCcw, AlertTriangle } from 'lucide-react';
import { Button } from '../ui/button';

type CaptionTabProps = {
  imageDataUri: string;
};

export default function CaptionTab({ imageDataUri }: CaptionTabProps) {
  const [result, setResult] = useState<GenerateImageCaptionOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const getCaption = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const output = await generateImageCaption({ photoDataUri: imageDataUri });
      setResult(output);
    } catch (err: any) {
      console.error("Failed to generate caption:", err);
      const isQuotaError = err.message?.includes('429') || err.message?.includes('Quota');
      const errorMsg = isQuotaError 
        ? 'Hệ thống đang quá tải (vượt quá giới hạn miễn phí). Vui lòng thử lại sau giây lát.' 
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
        <h3 className="font-semibold text-base flex items-center mb-2 text-primary">
          <Quote className="h-5 w-5 mr-2" />
          CHÚ THÍCH GỢI Ý
        </h3>
        <div className="bg-secondary/50 border border-primary/10 p-4 rounded-xl shadow-sm transition-all hover:shadow-md">
          <p className="italic leading-relaxed">"{result.caption}"</p>
        </div>
      </div>
      <div>
        <h3 className="font-semibold text-base flex items-center mb-2 text-primary">
          <Hash className="h-5 w-5 mr-2" />
          THẺ HASHTAGS
        </h3>
        <p className="text-muted-foreground bg-background border p-3 rounded-lg leading-loose">
          {result.hashtags}
        </p>
      </div>
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={getCaption} className="text-xs text-muted-foreground hover:text-primary">
          <RefreshCcw className="h-3 w-3 mr-1" /> Làm mới
        </Button>
      </div>
    </div>
  );
}
