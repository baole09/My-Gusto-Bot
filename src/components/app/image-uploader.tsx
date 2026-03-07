
"use client";

import { useState, useRef, type DragEvent, useEffect } from 'react';
import { UploadCloud, Loader2, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

type ImageUploaderProps = {
  onImageUpload: (dataUri: string) => void;
};

const fileToDataUri = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export default function ImageUploader({ onImageUpload }: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        variant: 'destructive',
        title: 'Định dạng không hợp lệ',
        description: 'Vui lòng tải lên một tệp hình ảnh.',
      });
      return;
    }
    
    setIsLoading(true);

    try {
      const dataUri = await fileToDataUri(file);
      onImageUpload(dataUri);
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Lỗi đọc tệp',
        description: 'Đã xảy ra lỗi khi xử lý hình ảnh.',
      });
      setIsLoading(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  if (!mounted) return null;

  return (
    <div
      className={`p-12 border-2 border-dashed rounded-2xl text-center transition-all duration-300 group cursor-pointer ${
        isDragging ? 'border-primary bg-primary/5 scale-[1.02]' : 'border-border bg-muted/30 hover:bg-muted/50 hover:border-primary/50'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleButtonClick}
    >
      <div className="flex flex-col items-center justify-center space-y-6">
        <div className="relative">
          <UploadCloud className={`h-16 w-16 transition-all duration-300 ${isDragging ? 'text-primary scale-110' : 'text-muted-foreground group-hover:text-primary group-hover:scale-110'}`} />
          <ImageIcon className="absolute -bottom-1 -right-1 h-6 w-6 text-primary bg-background rounded-full p-1 border shadow-sm" />
        </div>
        <div className="flex flex-col items-center gap-2 text-center">
            <h3 className="text-2xl font-bold tracking-tight text-foreground">
              Kéo & thả hình ảnh vào đây
            </h3>
            <p className="text-sm text-muted-foreground">
              hoặc nhấn để chọn tệp từ thiết bị
            </p>
        </div>
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/*"
          onChange={(e) => handleFile(e.target.files?.[0])}
          disabled={isLoading}
        />
        <Button disabled={isLoading} size="lg" className="px-8 font-semibold shadow-md">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Đang xử lý...
            </>
          ) : (
            'Chọn hình ảnh'
          )}
        </Button>
      </div>
    </div>
  );
}
