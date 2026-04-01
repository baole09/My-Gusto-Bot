
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import CaptionTab from './caption-tab';
import RecipeTab from './recipe-tab';
import StyleTab from './style-tab';
import ComboTab from './combo-tab';
import { Button } from '../ui/button';
import { ArrowLeft, Sparkles, ChefHat, Shirt, MessageSquare, Quote, Loader2 } from 'lucide-react';
import ChatTab from './chat-tab';
import { classifyImageContent } from '@/ai/flows/classify-image-content';

type ResultsDisplayProps = {
  imageDataUri: string;
  onReset: () => void;
};

export default function ResultsDisplay({
  imageDataUri,
  onReset,
}: ResultsDisplayProps) {
  const [contentType, setContentType] = useState<'food' | 'fashion' | 'unknown' | null>(null);
  const [isClassifying, setIsClassifying] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('caption');

  useEffect(() => {
    const classify = async () => {
      setIsClassifying(true);
      setActiveTab('caption');
      try {
        const result = await classifyImageContent(imageDataUri);
        const ct = result.content_type as 'food' | 'fashion' | 'unknown';
        setContentType(ct);
        // Auto-switch to the relevant tab after classification
        if (ct === 'food') setActiveTab('recipe');
        else if (ct === 'fashion') setActiveTab('style');
        // unknown → stay on caption
      } catch (error) {
        console.error("Failed to classify image:", error);
        setContentType('unknown');
      } finally {
        setIsClassifying(false);
      }
    };
    classify();
  }, [imageDataUri]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-1000">
       <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={onReset} className="hover:bg-primary/20 hover:text-primary font-bold rounded-full px-6 transition-all group">
            <ArrowLeft className="mr-2 h-4 w-4 group-hover:-translate-x-1 transition-transform" />
            Tải lên hình ảnh khác
          </Button>
          <div className="text-right">
             <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">Phân tích chuyên sâu</p>
             <div className="h-1 w-12 bg-primary ml-auto mt-1 rounded-full" />
          </div>
       </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-6">
            <Card className="shadow-2xl overflow-hidden border-none sticky top-28 ring-1 ring-primary/10 rounded-[2rem]">
                <CardContent className="p-0">
                    <div className="relative aspect-square rounded-[2rem] overflow-hidden group">
                    <Image
                        src={imageDataUri}
                        alt="Hình ảnh bạn đã tải lên"
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes="(max-width: 1024px) 100vw, 50vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity duration-500" />
                    <div className="absolute bottom-6 left-6 text-white">
                       <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Nguồn hình ảnh</p>
                       <p className="text-lg font-black italic">Tài liệu phân tích AI</p>
                    </div>
                    </div>
                </CardContent>
            </Card>
        </div>


        <Card className="shadow-2xl border-none ring-1 ring-primary/10 rounded-[2rem] bg-card/60 backdrop-blur-md">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-primary italic font-black text-2xl">
              <div className="p-2 bg-primary rounded-xl">
                 <Sparkles className="h-6 w-6 text-primary-foreground" />
              </div>
              Kết quả từ GustoBots AI
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isClassifying ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <Loader2 className="h-10 w-10 text-primary animate-spin" />
                <p className="text-sm font-bold text-muted-foreground italic">GustoBots đang nhận diện nội dung hình ảnh...</p>
              </div>
            ) : (
              <>
                {/* Detection result badge */}
                {contentType && contentType !== 'unknown' && (
                  <div className={`mb-4 flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest w-fit ${
                    contentType === 'food'
                      ? 'bg-primary/10 text-primary border border-primary/20'
                      : 'bg-accent/10 text-accent border border-accent/20'
                  }`}>
                    {contentType === 'food' ? (
                      <><ChefHat className="h-3.5 w-3.5" /> Phát hiện món ăn · Chuyển sang Công thức</>
                    ) : (
                      <><Shirt className="h-3.5 w-3.5" /> Phát hiện thời trang · Chuyển sang Phối đồ</>
                    )}
                  </div>
                )}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-4 h-auto bg-muted/40 p-2 rounded-2xl gap-1">
                  <TabsTrigger value="caption" className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-bold transition-all py-3 flex flex-col gap-1">
                    <Quote className="h-4 w-4" />
                    <span className="text-[10px] uppercase">Chú thích</span>
                  </TabsTrigger>

                  {contentType === 'food' ? (
                    <TabsTrigger value="recipe" className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-bold transition-all py-3 flex flex-col gap-1">
                      <ChefHat className="h-4 w-4" />
                      <span className="text-[10px] uppercase">Món ăn</span>
                    </TabsTrigger>
                  ) : (
                    <TabsTrigger value="style" className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-bold transition-all py-3 flex flex-col gap-1">
                      <Shirt className="h-4 w-4" />
                      <span className="text-[10px] uppercase">Phối đồ</span>
                    </TabsTrigger>
                  )}

                  <TabsTrigger value="combo" className="rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-orange-500 data-[state=active]:to-purple-600 data-[state=active]:text-white font-bold transition-all py-3 flex flex-col gap-1 relative">
                    <Sparkles className="h-4 w-4" />
                    <span className="text-[10px] uppercase">Combo</span>
                    <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-orange-500 animate-pulse border border-background" />
                  </TabsTrigger>

                  <TabsTrigger value="chat" className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-bold transition-all py-3 flex flex-col gap-1">
                    <MessageSquare className="h-4 w-4" />
                    <span className="text-[10px] uppercase">Chat</span>
                  </TabsTrigger>
                </TabsList>

                <div className="pt-8 min-h-[400px]">
                  <TabsContent value="caption" className="focus-visible:ring-0 animate-in fade-in slide-in-from-left-4 duration-500">
                    <CaptionTab imageDataUri={imageDataUri} />
                  </TabsContent>

                  {contentType === 'food' ? (
                    <TabsContent value="recipe" className="focus-visible:ring-0 animate-in fade-in slide-in-from-left-4 duration-500">
                      <RecipeTab imageDataUri={imageDataUri} />
                    </TabsContent>
                  ) : (
                    <TabsContent value="style" className="focus-visible:ring-0 animate-in fade-in slide-in-from-left-4 duration-500">
                      <StyleTab imageDataUri={imageDataUri} />
                    </TabsContent>
                  )}

                  <TabsContent value="combo" className="focus-visible:ring-0 animate-in fade-in slide-in-from-left-4 duration-500">
                    <ComboTab imageDataUri={imageDataUri} />
                  </TabsContent>

                  <TabsContent value="chat" className="focus-visible:ring-0 animate-in fade-in slide-in-from-left-4 duration-500">
                    <ChatTab imageDataUri={imageDataUri} />
                  </TabsContent>
                </div>
              </Tabs>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
