'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import {
  type LucideIcon,
  AppWindow,
  Braces,
  ChevronRight,
  FolderKanban,
  ImageIcon,
  MessageSquareText,
  Plus,
  Search,
  Sparkles,
  Telescope,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

type AssistantSidebarProps = {
  isLoading: boolean;
  searchValue: string;
  recentPrompts: string[];
  onNewChat: () => void;
  onSearchChange: (value: string) => void;
  onSelectPrompt: (prompt: string) => void;
};

type QuickAction = {
  title: string;
  description: string;
  icon: LucideIcon;
  href?: string;
  prompt?: string;
};

type ProjectShortcut = {
  title: string;
  description: string;
  prompt: string;
};

const quickActions: QuickAction[] = [
  {
    title: 'Ảnh',
    description: 'Chuyển sang chế độ phân tích hình ảnh',
    icon: ImageIcon,
    href: '/?mode=upload',
  },
  {
    title: 'Ứng dụng',
    description: 'Khởi tạo ý tưởng ứng dụng cho thương hiệu của bạn',
    icon: AppWindow,
    prompt:
      'Hãy gợi ý 3 ý tưởng ứng dụng kết hợp chủ đề ẩm thực Việt và thời trang hiện đại.',
  },
  {
    title: 'Nghiên cứu chuyên sâu',
    description: 'Chuẩn bị một câu hỏi phân tích dài và chi tiết',
    icon: Telescope,
    prompt:
      'Hãy phân tích chuyên sâu xu hướng thực đơn và phong cách trình bày phù hợp cho một thương hiệu Việt cao cấp.',
  },
  {
    title: 'Codex',
    description: 'Soạn câu trả lời theo dạng checklist có cấu trúc',
    icon: Braces,
    prompt:
      'Hãy trả lời theo dạng checklist từng bước và tách rõ phần nguyên liệu, cách làm, phong cách trình bày.',
  },
];

const projectShortcuts: ProjectShortcut[] = [
  {
    title: 'Ẩm thực Việt',
    description: 'Món vùng miền, mâm cỗ, công thức chuẩn vị',
    prompt:
      'Tư vấn giúp tôi một thực đơn món Việt cân bằng giữa truyền thống, đẹp mắt và dễ triển khai.',
  },
  {
    title: 'Phong cách thời trang',
    description: 'Phối màu, chất liệu, hình ảnh thương hiệu',
    prompt:
      'Hãy gợi ý phong cách thời trang phù hợp với một thương hiệu ẩm thực Việt cao cấp.',
  },
];

export default function AssistantSidebar({
  isLoading,
  searchValue,
  recentPrompts,
  onNewChat,
  onSearchChange,
  onSelectPrompt,
}: AssistantSidebarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <aside className="flex h-full min-h-[22rem] w-full flex-col overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/85 shadow-xl backdrop-blur-xl">
      <div className="border-b border-border/60 p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.28em] text-muted-foreground/70">
              Bảng điều hướng
            </p>
            <h2 className="mt-2 text-xl font-black tracking-tight text-foreground">
              Trợ lý bên cạnh cuộc trò chuyện
            </h2>
          </div>
          <div className="rounded-2xl bg-primary/10 p-3 text-primary shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
        </div>

        <Button
          onClick={onNewChat}
          disabled={isLoading}
          className="h-12 w-full justify-start rounded-2xl px-4 text-sm font-bold shadow-lg"
        >
          <Plus className="h-4 w-4" />
          Đoạn chat mới
        </Button>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchInputRef}
            value={searchValue}
            onChange={event => onSearchChange(event.target.value)}
            placeholder="Tìm kiếm đoạn chat"
            className="h-12 rounded-2xl border-border/70 bg-background/80 pl-11 pr-20 font-medium"
          />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded-full border border-border bg-muted/50 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Ctrl K
          </span>
        </div>
      </div>

      <ScrollArea className="flex-1 px-3 pb-4">
        <div className="space-y-6 py-4">
          <section>
            <div className="space-y-1.5">
              {quickActions.map(action => {
                const Icon = action.icon;
                const content = (
                  <>
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-muted text-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="truncate text-sm font-bold text-foreground">{action.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{action.description}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </>
                );

                if (action.href) {
                  return (
                    <Button
                      key={action.title}
                      asChild
                      variant="ghost"
                      className="group h-auto w-full justify-start rounded-2xl px-3 py-3 hover:bg-primary/8"
                    >
                      <Link href={action.href}>{content}</Link>
                    </Button>
                  );
                }

                return (
                  <Button
                    key={action.title}
                    type="button"
                    variant="ghost"
                    className="group h-auto w-full justify-start rounded-2xl px-3 py-3 hover:bg-primary/8"
                    onClick={() => action.prompt && onSelectPrompt(action.prompt)}
                  >
                    {content}
                  </Button>
                );
              })}
            </div>
          </section>

          <section className="space-y-3 px-2">
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-4 w-4 text-primary" />
              <h3 className="text-[11px] font-black uppercase tracking-[0.24em] text-muted-foreground">
                GPT
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                onSelectPrompt(
                  'Hãy trả lời như một trợ lý cao cấp, súc tích, có cấu trúc và bám sát ngữ cảnh cuộc trò chuyện hiện tại.'
                )
              }
              className="w-full rounded-[1.5rem] border border-border/70 bg-background/80 p-4 text-left transition-all hover:border-primary/30 hover:bg-primary/5"
            >
              <p className="text-sm font-bold text-foreground">GustoBots Premium</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Chế độ trả lời tập trung vào tư vấn ẩm thực, thời trang và cách trình bày nội dung rõ ràng.
              </p>
            </button>
          </section>

          <section className="space-y-3 px-2">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-accent" />
              <h3 className="text-[11px] font-black uppercase tracking-[0.24em] text-muted-foreground">
                Dự án
              </h3>
            </div>
            <div className="space-y-2">
              {projectShortcuts.map(project => (
                <button
                  key={project.title}
                  type="button"
                  onClick={() => onSelectPrompt(project.prompt)}
                  className="w-full rounded-[1.35rem] border border-border/70 bg-background/80 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-accent/30 hover:bg-accent/5"
                >
                  <p className="text-sm font-bold text-foreground">{project.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {project.description}
                  </p>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3 px-2">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[11px] font-black uppercase tracking-[0.24em] text-muted-foreground">
                Các đoạn chat của bạn
              </h3>
              <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                {recentPrompts.length} mục
              </span>
            </div>

            {recentPrompts.length > 0 ? (
              <div className="space-y-2">
                {recentPrompts.map(prompt => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSelectPrompt(prompt)}
                    className={cn(
                      'w-full rounded-[1.25rem] border border-border/70 bg-background/80 px-4 py-3 text-left transition-all hover:border-primary/30 hover:bg-primary/5'
                    )}
                  >
                    <p className="line-clamp-2 text-sm font-medium text-foreground">{prompt}</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-[1.35rem] border border-dashed border-border/80 bg-muted/20 p-4">
                <p className="text-sm font-bold text-foreground">Chưa có lịch sử phù hợp</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Hãy gửi vài câu hỏi để sidebar bắt đầu lưu lại các chủ đề gần đây.
                </p>
              </div>
            )}
          </section>
        </div>
      </ScrollArea>
    </aside>
  );
}
