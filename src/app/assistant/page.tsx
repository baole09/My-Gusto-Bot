
// @ts-nocheck
'use client';

export { default } from '@/components/app/assistant-workspace-page';

import { useState, useRef, useEffect } from 'react';
import Header from '@/components/app/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Send, Loader2, MessageSquare, User, Sparkles, History, ArrowLeft, Paperclip, X } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import Link from 'next/link';
import MarkdownMessage from '@/components/app/markdown-message';

type Message = {
  role: 'user' | 'model';
  content: string;
};

function LegacyAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{ name: string; data: string; type: string } | null>(null);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const STORAGE_KEY = 'gustoAssistantHistory';

  const { firestore } = useFirestore();
  const { user } = useUser();

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Message[];
        if (Array.isArray(parsed)) {
          setMessages(parsed);
        }
      }
    } catch {
      // ignore malformed storage
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
      if (viewport) {
        viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
      }
    }
  }, [messages, isLoading]);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const maxSize = 20 * 1024 * 1024; // 20MB limit
    if (file.size > maxSize) {
      toast({
        variant: 'destructive',
        title: 'Tệp quá lớn',
        description: 'Kích thước tệp không được vượt quá 20MB.',
      });
      return;
    }

    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = e.target?.result as string;
        setAttachedFile({
          name: file.name,
          data: data,
          type: file.type,
        });
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Lỗi tệp',
        description: 'Không thể đọc tệp. Vui lòng thử lại.',
      });
    }
  };

  const removeAttachedFile = () => {
    setAttachedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSendMessage = async () => {
    if ((!input.trim() && !attachedFile) || isLoading) return;

    const userMessage: Message = { role: 'user', content: input || `[Tệp: ${attachedFile?.name}]` };
    const currentInput = input;
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    const body: any = {
      history: newMessages,
      prompt: currentInput,
    };

    if (attachedFile) {
      body.attachedFile = attachedFile;
    }

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.body) throw new Error('Không thể khởi tạo luồng dữ liệu.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedContent = '';
      let isFirstChunk = true;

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
                if (isFirstChunk) {
                  setMessages(prev => [...prev, { role: 'model', content: '' }]);
                  isFirstChunk = false;
                }
                accumulatedContent += data.chunk;
                setMessages(prev => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  if (last && last.role === 'model') {
                    last.content = accumulatedContent;
                  }
                  return updated;
                });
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

      if (user && firestore) {
        addDocumentNonBlocking(
          collection(firestore, 'users', user.uid, 'imageInteractions'),
          {
            userId: user.uid,
            title: currentInput.substring(0, 50),
            initialRecognitionDescription: 'Hội thoại GustoBots',
            generatedTextContent: accumulatedContent,
            originalImageUrl: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }
        );
      }

    } catch (error: any) {
      const isQuotaError = error.message?.includes('quá tải') || error.message?.includes('429');
      toast({
        variant: 'destructive',
        title: isQuotaError ? 'Giới hạn yêu cầu' : 'Lỗi GustoBots',
        description: error.message || 'Đã có lỗi xảy ra.',
      });
      setInput(currentInput);
    } finally {
      setIsLoading(false);
      removeAttachedFile();
    }
  };

  if (!mounted) return null;

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center text-sm font-bold text-muted-foreground hover:text-primary transition-colors">
            <ArrowLeft className="mr-2 h-4 w-4" /> Quay lại trang chủ
          </Link>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary bg-primary/10 px-3 py-1.5 rounded-full">
            <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Chuyên gia đang trực tuyến
          </div>
        </div>

        <Card className="shadow-2xl border-none h-[75vh] flex flex-col overflow-hidden bg-card/60 backdrop-blur-md ring-1 ring-primary/10">
          <CardHeader className="bg-primary/10 py-5 border-b">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-primary font-bold">
                <div className="p-2.5 bg-primary rounded-2xl shadow-lg">
                  <Sparkles className="h-6 w-6 text-primary-foreground" />
                </div>
                <div>
                  <p className="text-xl italic leading-none">GustoBots</p>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-[0.2em] mt-1 opacity-70">Ẩm thực & Thời trang Premium</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" className="rounded-full hover:bg-primary/20">
                  <History className="h-5 w-5 text-muted-foreground" />
                </Button>
              </div>
            </CardTitle>
          </CardHeader>

          <CardContent className="flex-grow p-0 flex flex-col relative overflow-hidden">
            <ScrollArea className="flex-grow p-6 md:p-10" ref={scrollAreaRef}>
              <div className="space-y-10 max-w-4xl mx-auto">
                {messages.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-24 text-center space-y-8 animate-in fade-in zoom-in duration-1000">
                    <div className="relative">
                      <MessageSquare className="h-24 w-24 text-primary opacity-10" />
                      <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-10 text-primary" />
                    </div>
                    <div className="space-y-3">
                      <h2 className="text-3xl font-black text-foreground italic">Xin chào, tôi là GustoBots!</h2>
                      <p className="text-muted-foreground max-w-md mx-auto font-medium">Bạn cần tư vấn về món ăn Việt Nam chuẩn vị hay phong cách thời trang phối màu tinh tế?</p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-3">
                      <Button variant="outline" onClick={() => { setInput("Cách nấu Bún bò Huế chuẩn vị cố đô?"); }} className="rounded-full px-6 border-primary/20 hover:bg-primary/10 hover:text-primary transition-all font-bold italic">🍜 Bún bò Huế</Button>
                      <Button variant="outline" onClick={() => { setInput("Phối đồ với áo dài màu tím nhạt thế nào cho sang?"); }} className="rounded-full px-6 border-primary/20 hover:bg-primary/10 hover:text-primary transition-all font-bold italic">👘 Phối đồ Áo dài</Button>
                      <Button variant="outline" onClick={() => { setInput("Mâm cơm Tết Miền Nam có gì đặc biệt?"); }} className="rounded-full px-6 border-primary/20 hover:bg-primary/10 hover:text-primary transition-all font-bold italic">🧧 Mâm cơm Tết</Button>
                    </div>
                  </div>
                )}

                {messages.map((message, index) => (
                  <div key={index} className={cn('flex items-start gap-5 group', message.role === 'user' ? 'flex-row-reverse' : 'flex-row')}>
                    <Avatar className={cn('h-12 w-12 border-2 shadow-md shrink-0 transition-transform group-hover:scale-110', message.role === 'user' ? 'border-primary' : 'border-accent bg-primary')}>
                      <AvatarFallback className={message.role === 'user' ? 'bg-background' : 'text-primary-foreground'}>
                        {message.role === 'user' ? <User className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
                      </AvatarFallback>
                    </Avatar>
                    <div className={cn(
                      'p-5 rounded-3xl max-w-[80%] text-sm leading-relaxed shadow-sm transition-all duration-300 border',
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-tr-none border-primary/20'
                        : 'bg-card border-border rounded-tl-none group-hover:shadow-md group-hover:border-primary/30'
                    )}>
                      <MarkdownMessage content={message.content} role={message.role} />
                    </div>
                  </div>
                ))}

                {isLoading && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
                  <div className="flex items-start gap-5 flex-row animate-in fade-in duration-300">
                    <Avatar className="h-12 w-12 border-2 border-accent bg-primary shrink-0 shadow-md">
                      <AvatarFallback className="text-primary-foreground animate-pulse">
                        <Sparkles className="h-6 w-6" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="p-5 rounded-3xl bg-card border border-border rounded-tl-none flex items-center gap-4 shadow-inner">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <span className="text-xs text-muted-foreground font-bold italic tracking-wider">GustoBots đang phân tích dữ liệu chuyên sâu...</span>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="p-6 md:p-8 bg-background border-t">
              {attachedFile && (
                <div className="max-w-4xl mx-auto mb-4 flex items-center justify-between bg-primary/10 border border-primary/20 p-3 rounded-xl">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Paperclip className="h-4 w-4 text-primary" />
                    <span className="text-primary truncate">{attachedFile.name}</span>
                  </div>
                  <Button
                    onClick={removeAttachedFile}
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 hover:bg-destructive/20 hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
              <div className="max-w-4xl mx-auto flex gap-4 bg-muted/30 p-2.5 rounded-[2rem] border shadow-inner focus-within:ring-2 ring-primary/30 transition-all">
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileSelect}
                  className="hidden"
                  accept=".pdf,.doc,.docx,.txt,.csv,.xlsx,.xls,.pptx,.jpg,.jpeg,.png,.gif,.webp"
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="ghost"
                  size="sm"
                  className="rounded-full h-12 w-12 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                  title="Đính kèm tệp (PDF, Word, Excel, Hình ảnh...)"
                >
                  <Paperclip className="h-5 w-5" />
                </Button>
                <Input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                  placeholder="Hỏi về món ăn, mâm cơm Tết hoặc cách phối đồ thời trang..."
                  className="border-none bg-transparent focus-visible:ring-0 px-6 py-7 text-base font-medium"
                  disabled={isLoading}
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={isLoading || (!input.trim() && !attachedFile)}
                  className="rounded-full w-14 h-14 p-0 shrink-0 shadow-xl hover:scale-105 active:scale-95 transition-all bg-primary hover:bg-primary/90"
                >
                  <Send className="h-6 w-6 text-primary-foreground" />
                  <span className="sr-only">Gửi</span>
                </Button>
              </div>
              <div className="max-w-4xl mx-auto mt-4 text-center">
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold opacity-50">Sử dụng Gemini 2.5 Flash để cung cấp thông tin chính xác nhất</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
