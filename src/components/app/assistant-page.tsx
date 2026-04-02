'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { collection, serverTimestamp } from 'firebase/firestore';
import {
  ArrowLeft,
  Loader2,
  MessageSquare,
  Paperclip,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';

import AssistantSidebar from '@/components/app/assistant-sidebar';
import Header from '@/components/app/header';
import MarkdownMessage from '@/components/app/markdown-message';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useFirestore, useUser } from '@/firebase';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type Message = {
  role: 'user' | 'model';
  content: string;
};

type AttachedFile = {
  name: string;
  data: string;
  type: string;
};

const STORAGE_KEY = 'gustoAssistantHistory';

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [attachedFile, setAttachedFile] = useState<AttachedFile | null>(null);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const promptInputRef = useRef<HTMLInputElement>(null);

  const firestore = useFirestore();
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
      // Ignore malformed storage content.
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!scrollAreaRef.current) {
      return;
    }

    const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
    if (viewport) {
      viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const maxSize = 20 * 1024 * 1024;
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
      reader.onload = loadEvent => {
        const data = loadEvent.target?.result as string;
        setAttachedFile({
          name: file.name,
          data,
          type: file.type,
        });
      };
      reader.readAsDataURL(file);
    } catch {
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

  const handleNewChat = () => {
    if (isLoading) {
      return;
    }

    setMessages([]);
    setInput('');
    setSidebarSearch('');
    removeAttachedFile();
    localStorage.removeItem(STORAGE_KEY);

    toast({
      title: 'Đã tạo đoạn chat mới',
      description: 'Khung trò chuyện đã được làm mới.',
    });
  };

  const handlePromptSelection = (prompt: string) => {
    setInput(prompt);
    requestAnimationFrame(() => promptInputRef.current?.focus());
  };

  const recentPrompts: string[] = [];
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role !== 'user') {
      continue;
    }

    const value = message.content.trim();
    if (!value || value.startsWith('[Tệp:') || recentPrompts.includes(value)) {
      continue;
    }

    recentPrompts.push(value);
    if (recentPrompts.length === 8) {
      break;
    }
  }

  const normalizedSearch = sidebarSearch.trim().toLowerCase();
  const filteredPrompts = normalizedSearch
    ? recentPrompts.filter(prompt => prompt.toLowerCase().includes(normalizedSearch))
    : recentPrompts;

  const handleSendMessage = async () => {
    if ((!input.trim() && !attachedFile) || isLoading) {
      return;
    }

    const trimmedInput = input.trim();
    const userMessage: Message = {
      role: 'user',
      content: trimmedInput || `[Tệp: ${attachedFile?.name}]`,
    };
    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    const body: {
      history: Message[];
      prompt: string;
      attachedFile?: AttachedFile;
    } = {
      history: updatedMessages,
      prompt: trimmedInput,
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

      if (!response.body) {
        throw new Error('Không thể khởi tạo luồng dữ liệu.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedContent = '';
      let isFirstChunk = true;

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.startsWith('data: ')) {
            continue;
          }

          const jsonStr = line.substring(6).trim();
          if (!jsonStr) {
            continue;
          }

          try {
            const data = JSON.parse(jsonStr);

            if (data.chunk) {
              if (isFirstChunk) {
                setMessages(prev => [...prev, { role: 'model', content: '' }]);
                isFirstChunk = false;
              }

              accumulatedContent += data.chunk;
              setMessages(prev => {
                const nextMessages = [...prev];
                const lastMessage = nextMessages[nextMessages.length - 1];

                if (lastMessage && lastMessage.role === 'model') {
                  nextMessages[nextMessages.length - 1] = {
                    ...lastMessage,
                    content: accumulatedContent,
                  };
                }

                return nextMessages;
              });
            } else if (data.error) {
              throw new Error(data.error);
            }
          } catch (error) {
            if (error instanceof SyntaxError) {
              continue;
            }
            throw error;
          }
        }
      }

      if (user && firestore) {
        addDocumentNonBlocking(collection(firestore, 'users', user.uid, 'imageInteractions'), {
          userId: user.uid,
          title: (trimmedInput || attachedFile?.name || 'Cuộc trò chuyện mới').substring(0, 50),
          initialRecognitionDescription: 'Hội thoại GustoBots',
          generatedTextContent: accumulatedContent,
          originalImageUrl: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error: any) {
      const isQuotaError =
        error.message?.includes('quá tải') || error.message?.includes('429');

      toast({
        variant: 'destructive',
        title: isQuotaError ? 'Giới hạn yêu cầu' : 'Lỗi GustoBots',
        description: error.message || 'Đã có lỗi xảy ra.',
      });

      setInput(trimmedInput);
    } finally {
      setIsLoading(false);
      removeAttachedFile();
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="flex-grow">
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/"
              className="flex items-center text-sm font-bold text-muted-foreground transition-colors hover:text-primary"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Quay lại trang chủ
            </Link>

            <div className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-primary">
              <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
              Chuyên gia đang trực tuyến
            </div>
          </div>

          <Card className="min-h-[75vh] overflow-hidden border-none bg-card/60 shadow-2xl ring-1 ring-primary/10 backdrop-blur-md lg:h-[75vh]">
            <div className="flex h-full flex-col lg:flex-row">
              <div className="flex min-h-0 flex-1 flex-col">
                <CardHeader className="border-b bg-primary/10 py-5">
                  <CardTitle className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4 font-bold text-primary">
                      <div className="rounded-2xl bg-primary p-2.5 shadow-lg">
                        <Sparkles className="h-6 w-6 text-primary-foreground" />
                      </div>
                      <div>
                        <p className="text-xl italic leading-none">GustoBots</p>
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/70">
                          Ẩm thực và Thời trang Premium
                        </p>
                      </div>
                    </div>

                    <div className="rounded-full border border-primary/15 bg-background/60 px-4 py-2 text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">
                      Có bảng điều hướng bên phải
                    </div>
                  </CardTitle>
                </CardHeader>

                <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
                  <ScrollArea className="flex-1 p-6 md:p-10" ref={scrollAreaRef}>
                    <div className="mx-auto max-w-4xl space-y-10">
                      {messages.length === 0 && (
                        <div className="animate-in fade-in zoom-in duration-1000 flex flex-col items-center justify-center space-y-8 py-24 text-center">
                          <div className="relative">
                            <MessageSquare className="h-24 w-24 text-primary/10" />
                            <Sparkles className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 text-primary" />
                          </div>

                          <div className="space-y-3">
                            <h2 className="text-3xl font-black italic text-foreground">
                              Xin chào, tôi là GustoBots
                            </h2>
                            <p className="mx-auto max-w-md font-medium text-muted-foreground">
                              Bạn cần tư vấn về món ăn Việt Nam chuẩn vị hay phong cách thời
                              trang phối màu tinh tế?
                            </p>
                          </div>

                          <div className="flex flex-wrap justify-center gap-3">
                            <Button
                              variant="outline"
                              onClick={() =>
                                handlePromptSelection('Cách nấu bún bò Huế chuẩn vị cố đô?')
                              }
                              className="rounded-full border-primary/20 px-6 font-bold italic transition-all hover:bg-primary/10 hover:text-primary"
                            >
                              Bún bò Huế
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() =>
                                handlePromptSelection(
                                  'Phối đồ với áo dài màu tím nhạt thế nào cho sang?'
                                )
                              }
                              className="rounded-full border-primary/20 px-6 font-bold italic transition-all hover:bg-primary/10 hover:text-primary"
                            >
                              Phối đồ Áo dài
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() =>
                                handlePromptSelection(
                                  'Mâm cơm Tết miền Nam có gì đặc biệt?'
                                )
                              }
                              className="rounded-full border-primary/20 px-6 font-bold italic transition-all hover:bg-primary/10 hover:text-primary"
                            >
                              Mâm cơm Tết
                            </Button>
                          </div>
                        </div>
                      )}

                      {messages.map((message, index) => (
                        <div
                          key={`${message.role}-${index}`}
                          className={cn(
                            'group flex items-start gap-5',
                            message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                          )}
                        >
                          <Avatar
                            className={cn(
                              'h-12 w-12 shrink-0 border-2 shadow-md transition-transform group-hover:scale-110',
                              message.role === 'user'
                                ? 'border-primary'
                                : 'border-accent bg-primary'
                            )}
                          >
                            <AvatarFallback
                              className={
                                message.role === 'user'
                                  ? 'bg-background'
                                  : 'text-primary-foreground'
                              }
                            >
                              {message.role === 'user' ? (
                                <User className="h-6 w-6" />
                              ) : (
                                <Sparkles className="h-6 w-6" />
                              )}
                            </AvatarFallback>
                          </Avatar>

                          <div
                            className={cn(
                              'max-w-[80%] rounded-3xl border p-5 text-sm leading-relaxed shadow-sm transition-all duration-300',
                              message.role === 'user'
                                ? 'rounded-tr-none border-primary/20 bg-primary text-primary-foreground'
                                : 'rounded-tl-none border-border bg-card group-hover:border-primary/30 group-hover:shadow-md'
                            )}
                          >
                            <MarkdownMessage content={message.content} role={message.role} />
                          </div>
                        </div>
                      ))}

                      {isLoading &&
                        messages.length > 0 &&
                        messages[messages.length - 1].role === 'user' && (
                          <div className="animate-in fade-in duration-300 flex flex-row items-start gap-5">
                            <Avatar className="h-12 w-12 shrink-0 border-2 border-accent bg-primary shadow-md">
                              <AvatarFallback className="animate-pulse text-primary-foreground">
                                <Sparkles className="h-6 w-6" />
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex items-center gap-4 rounded-3xl rounded-tl-none border border-border bg-card p-5 shadow-inner">
                              <Loader2 className="h-5 w-5 animate-spin text-primary" />
                              <span className="text-xs font-bold italic tracking-wider text-muted-foreground">
                                GustoBots đang phân tích dữ liệu chuyên sâu...
                              </span>
                            </div>
                          </div>
                        )}
                    </div>
                  </ScrollArea>

                  <div className="border-t bg-background p-6 md:p-8">
                    {attachedFile && (
                      <div className="mx-auto mb-4 flex max-w-4xl items-center justify-between rounded-xl border border-primary/20 bg-primary/10 p-3">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Paperclip className="h-4 w-4 text-primary" />
                          <span className="truncate text-primary">{attachedFile.name}</span>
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

                    <div className="mx-auto flex max-w-4xl gap-4 rounded-[2rem] border bg-muted/30 p-2.5 shadow-inner transition-all focus-within:ring-2 ring-primary/30">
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
                        className="h-12 w-12 rounded-full p-0 text-muted-foreground transition-all hover:bg-primary/10 hover:text-primary"
                        title="Đính kèm tệp"
                        disabled={isLoading}
                      >
                        <Paperclip className="h-5 w-5" />
                      </Button>

                      <Input
                        ref={promptInputRef}
                        value={input}
                        onChange={event => setInput(event.target.value)}
                        onKeyDown={event => {
                          if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        placeholder="Hỏi về món ăn, mâm cơm Tết hoặc cách phối đồ thời trang..."
                        className="border-none bg-transparent px-6 py-7 text-base font-medium focus-visible:ring-0"
                        disabled={isLoading}
                      />

                      <Button
                        onClick={handleSendMessage}
                        disabled={isLoading || (!input.trim() && !attachedFile)}
                        className="h-14 w-14 shrink-0 rounded-full bg-primary p-0 shadow-xl transition-all hover:scale-105 hover:bg-primary/90 active:scale-95"
                      >
                        <Send className="h-6 w-6 text-primary-foreground" />
                        <span className="sr-only">Gửi</span>
                      </Button>
                    </div>

                    <div className="mx-auto mt-4 max-w-4xl text-center">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">
                        Sử dụng Gemini 2.5 Flash để cung cấp thông tin chính xác nhất
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="w-full border-t border-border/60 bg-background/50 p-3 lg:w-[360px] lg:border-l lg:border-t-0 lg:p-4">
                <AssistantSidebar
                  isLoading={isLoading}
                  searchValue={sidebarSearch}
                  recentPrompts={filteredPrompts}
                  onNewChat={handleNewChat}
                  onSearchChange={setSidebarSearch}
                  onSelectPrompt={handlePromptSelection}
                />
              </div>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
