"use client";

import { useState } from 'react';
import Image from 'next/image';
import { transformImageStyle } from '@/ai/flows/transform-image-style';
import { useToast } from '@/hooks/use-toast';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Loader2, Download, Wand2, RefreshCcw } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';

type ArtifyTabProps = {
  imageDataUri: string;
};

const styles = [
  { label: 'Hoạt hình (Anime)', value: 'Anime' },
  { label: 'Cổ điển (Vintage)', value: 'Vintage' },
  { label: 'Tranh sơn dầu', value: 'Oil Painting' },
  { label: 'Tương lai (Cyberpunk)', value: 'Cyberpunk' },
  { label: 'Tranh màu nước', value: 'Watercolor' }
];

export default function ArtifyTab({ imageDataUri }: ArtifyTabProps) {
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  const [transformedImage, setTransformedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleTransform = async () => {
    if (!selectedStyle) {
      toast({
        title: 'Chưa chọn phong cách',
        description: 'Vui lòng chọn một phong cách nghệ thuật để áp dụng.',
        variant: 'destructive',
      });
      return;
    }
    
    setIsLoading(true);
    setTransformedImage(null);
    try {
      const result = await transformImageStyle({
        photoDataUri: imageDataUri,
        style: selectedStyle,
      });
      setTransformedImage(result.transformedPhotoDataUri);
    } catch (error) {
      console.error("Failed to transform image:", error);
      toast({
        variant: 'destructive',
        title: 'Biến hóa thất bại',
        description: 'Dịch vụ biến hóa hình ảnh hiện không khả dụng. Vui lòng thử lại sau.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-2 bg-muted/30 p-2 rounded-xl border">
        <Select value={selectedStyle} onValueChange={setSelectedStyle}>
          <SelectTrigger className="flex-grow border-none bg-transparent shadow-none focus:ring-0">
            <SelectValue placeholder="Chọn phong cách nghệ thuật" />
          </SelectTrigger>
          <SelectContent className="rounded-xl">
            {styles.map((style) => (
              <SelectItem key={style.value} value={style.value} className="rounded-lg">
                {style.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={handleTransform} disabled={isLoading || !selectedStyle} className="rounded-lg px-6 shadow-sm">
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
          Biến hóa
        </Button>
      </div>
      
      <div className="relative aspect-[4/3] w-full bg-secondary/20 rounded-2xl flex items-center justify-center overflow-hidden border-2 border-dashed border-primary/10 shadow-inner group">
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4 bg-background/50 backdrop-blur-sm z-10">
            <Loader2 className="h-12 w-12 text-primary animate-spin" />
            <p className="text-sm font-bold text-primary animate-pulse">Đang phù phép...</p>
          </div>
        )}
        
        {transformedImage && !isLoading ? (
          <>
            <Image
              src={transformedImage}
              alt={`Ảnh đã biến hóa phong cách ${selectedStyle}`}
              fill
              className="object-contain animate-in zoom-in duration-700"
              sizes="(max-width: 1024px) 100vw, 50vw"
              unoptimized
            />
            <div className="absolute bottom-4 right-4 flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setTransformedImage(null)} className="rounded-full shadow-lg">
                <RefreshCcw className="h-4 w-4 mr-2" /> Làm mới
              </Button>
              <a
                href={transformedImage}
                target="_blank"
                rel="noopener noreferrer"
                download={`lifevision-ai-${selectedStyle.toLowerCase()}.png`}
              >
                <Button size="sm" className="rounded-full shadow-lg">
                  <Download className="h-4 w-4 mr-2" /> Tải về
                </Button>
              </a>
            </div>
          </>
        ) : !isLoading && (
          <div className="flex flex-col items-center text-center p-8 space-y-4 opacity-50">
             <Wand2 className="h-16 w-16 text-primary" />
             <div className="max-w-[250px]">
                <p className="text-lg font-bold">Tạo tác nghệ thuật</p>
                <p className="text-xs">Chọn một phong cách và nhấn "Biến hóa" để xem điều kỳ diệu!</p>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
