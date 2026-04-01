
'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Send, Bot, Loader2, User, Sparkles, Paperclip, X } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { useFirestore, useUser } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import MarkdownMessage from './markdown-message';

type Message = {
  role: 'user' | 'model';
  content: string;
};

type ChatTabProps = {
  imageDataUri: string;
};

export default function ChatTab({ imageDataUri }: ChatTabProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{ name: string; data: string; type: string } | null>(null);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isFirstMessage = useRef(true);
  const STORAGE_KEY = 'gustoChatHistory';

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

  // Cuộn xuống khi có tin nhắn mới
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
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    const body: any = {
      history: updatedMessages,
      prompt: currentInput,
    };

    if (attachedFile) {
      body.attachedFile = attachedFile;
    }

    if (isFirstMessage.current) {
      body.photoDataUri = imageDataUri;
      isFirstMessage.current = false;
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
                  const newMessages = [...prev];
                  const lastMessage = newMessages[newMessages.length - 1];
                  if (lastMessage && lastMessage.role === 'model') {
                    lastMessage.content = accumulatedContent;
                  }
                  return newMessages;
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

      // Lưu lịch sử phân tích ảnh vào Firestore
      if (user && firestore) {
        addDocumentNonBlocking(
          collection(firestore, 'users', user.uid, 'imageInteractions'),
          {
            userId: user.uid,
            title: `Phân tích: ${currentInput.substring(0, 30)}...`,
            initialRecognitionDescription: 'GustoBots - Phân tích ảnh',
            generatedTextContent: accumulatedContent,
            originalImageUrl: imageDataUri,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }
        );
      }

    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Lỗi Chat',
        description: error.message || 'Đã có lỗi xảy ra.',
      });
      setInput(currentInput);
    } finally {
      setIsLoading(false);
      removeAttachedFile();
    }
  };

  return (
    <div className="flex flex-col h-[60vh] bg-card border rounded-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-500">
      <div className="bg-primary/5 px-4 py-2 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Chuyên gia GustoBots đang trực</span>
        </div>
        <Sparkles className="h-3 w-3 text-primary opacity-50" />
      </div>

      <ScrollArea className="flex-grow p-4 md:p-6" ref={scrollAreaRef}>
        <div className="space-y-6">
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground pt-16 space-y-4 animate-in fade-in duration-1000">
              <Bot className="mx-auto h-16 w-16 opacity-10" />
              <div className="px-6 space-y-1">
                <p className="font-bold text-foreground">Hỏi tôi về nội dung trong ảnh!</p>
                <p className="text-xs">GustoBots sẽ phân tích và đưa ra câu trả lời chi tiết nhất.</p>
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div key={index} className={cn('flex items-start gap-3', message.role === 'user' ? 'justify-end' : 'justify-start')}>
              {message.role === 'model' && (
                <Avatar className="h-8 w-8 border shadow-sm bg-primary">
                  <AvatarFallback className="text-[10px] text-primary-foreground"><Bot className="h-4 w-4" /></AvatarFallback>
                </Avatar>
              )}
              <div className={cn(
                'p-3.5 rounded-2xl max-w-[85%] text-xs leading-relaxed shadow-sm transition-all',
                message.role === 'user'
                  ? 'bg-primary text-primary-foreground rounded-tr-none'
                  : 'bg-muted border rounded-tl-none'
              )}>
                <MarkdownMessage content={message.content} role={message.role} />
              </div>
              {message.role === 'user' && (
                <Avatar className="h-8 w-8 border shadow-sm bg-secondary">
                  <AvatarFallback className="text-[10px] text-secondary-foreground"><User className="h-4 w-4" /></AvatarFallback>
                </Avatar>
              )}
            </div>
          ))}

          {isLoading && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
            <div className="flex items-start gap-3 justify-start animate-in fade-in duration-300">
              <Avatar className="h-8 w-8 border shadow-sm bg-primary">
                <AvatarFallback className="text-primary-foreground animate-pulse"><Bot className="h-4 w-4" /></AvatarFallback>
              </Avatar>
              <div className="p-3 bg-muted rounded-2xl rounded-tl-none border flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                <span className="text-[10px] italic text-muted-foreground">GustoBots đang phân tích dữ liệu...</span>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 bg-muted/20 border-t">
        {attachedFile && (
          <div className="mb-3 p-2 bg-primary/10 rounded-lg border border-primary/20 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-foreground">
              <Paperclip className="h-3 w-3" />
              <span>{attachedFile.name}</span>
            </div>
            <button
              onClick={removeAttachedFile}
              className="hover:bg-primary/20 p-1 rounded transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
        <div className="flex gap-2 bg-background p-1 rounded-xl border shadow-sm focus-within:ring-2 ring-primary/10 transition-all">
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            className="hidden"
            accept=".pdf,.doc,.docx,.txt,.xlsx,.xls,.csv,.jpg,.jpeg,.png,.gif,.mp3,.mp4,.wav"
            disabled={isLoading}
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            variant="ghost"
            className="h-10 w-10 p-0 rounded-lg shrink-0 hover:bg-muted"
            title="Đính kèm tệp"
          >
            <Paperclip className="h-4 w-4" />
          </Button>
          <Input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
            placeholder="Hỏi về món ăn..."
            className="h-10 text-sm border-none bg-transparent focus-visible:ring-0 px-4"
            disabled={isLoading}
          />
          <Button
            onClick={handleSendMessage}
            disabled={isLoading || (!input.trim() && !attachedFile)}
            className="h-10 w-10 p-0 rounded-lg shrink-0 shadow-md active:scale-95 transition-transform"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
