"use client";

import { useState, useEffect, useCallback } from 'react';
import { suggestOutfitMatching, SuggestOutfitMatchingOutput } from '@/ai/flows/suggest-outfit-matching';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '../ui/skeleton';
import { Sparkles, Shirt, Wand, RefreshCcw, AlertTriangle } from 'lucide-react';
import { Button } from '../ui/button';

type StyleTabProps = {
  imageDataUri: string;
};

export default function StyleTab({ imageDataUri }: StyleTabProps) {
  const [result, setResult] = useState<SuggestOutfitMatchingOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const getStyle = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const output = await suggestOutfitMatching({ outfitPhotoDataUri: imageDataUri });
      if (output.styleDescription && output.suggestedMatches?.length > 0) {
          setResult(output);
      } else {
          setResult(null);
      }
    } catch (err: any) {
      console.error("Failed to suggest outfit matching:", err);
      const errorText = String(err?.message || '');
      const normalizedError = errorText.toLowerCase();
      const isQuotaError =
        normalizedError.includes('429') ||
        normalizedError.includes('quota') ||
        normalizedError.includes('resource_exhausted');
      const errorMsg = isQuotaError
        ? 'Hệ thống AI đang tạm chạm giới hạn yêu cầu. Vui lòng thử lại sau ít phút.'
        : 'Không thể nhận diện trang phục hoặc đưa ra gợi ý phối đồ.';
      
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
    getStyle();
  }, [getStyle]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/2 rounded-lg" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-destructive/5 rounded-xl border border-destructive/20 text-center space-y-4">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <p className="text-sm font-medium text-destructive">{error}</p>
        <Button variant="outline" size="sm" onClick={getStyle} className="gap-2">
          <RefreshCcw className="h-4 w-4" />
          Thử lại
        </Button>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="text-center p-12 border border-dashed rounded-xl space-y-4">
        <Shirt className="h-12 w-12 mx-auto opacity-10" />
        <p className="text-muted-foreground text-sm">Không tìm thấy trang phục nào trong ảnh. Hãy thử tải lên ảnh quần áo hoặc người mẫu nhé!</p>
        <Button variant="outline" size="sm" onClick={getStyle}>Thử lại</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-sm animate-in fade-in duration-500">
      <div className="group">
        <h3 className="font-bold text-base flex items-center mb-3 text-primary">
          <Wand className="h-5 w-5 mr-2" />
          MÔ TẢ PHONG CÁCH
        </h3>
        <div className="bg-secondary/50 p-4 rounded-xl border border-primary/10 shadow-sm">
          <p className="leading-relaxed">{result.styleDescription}</p>
        </div>
      </div>
      <div>
        <h3 className="font-bold text-base flex items-center mb-3 text-primary">
          <Shirt className="h-5 w-5 mr-2" />
          GỢI Ý PHỐI ĐỒ
        </h3>
        <ul className="grid grid-cols-1 gap-2">
          {result.suggestedMatches.map((match, index) => (
            <li key={index} className="flex items-center p-3 bg-background border rounded-lg shadow-sm hover:shadow-md transition-shadow group/item">
              <Sparkles className="h-4 w-4 mr-3 text-primary/60 group-hover/item:text-primary transition-colors shrink-0"/> 
              <span className="font-medium">{match}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={getStyle} className="text-xs text-muted-foreground">
          <RefreshCcw className="h-3 w-3 mr-1" /> Cập nhật lại
        </Button>
      </div>
    </div>
  );
}
