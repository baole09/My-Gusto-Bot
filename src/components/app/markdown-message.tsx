'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';

interface MarkdownMessageProps {
    content: string;
    role: 'user' | 'model';
    className?: string;
}

export default function MarkdownMessage({ content, role, className }: MarkdownMessageProps) {
    return (
        <div
            className={cn(
                'prose prose-sm max-w-none',
                'prose-p:margin-0 prose-p:leading-relaxed',
                'prose-headings:margin-1 prose-headings:font-bold',
                'prose-h1:text-base prose-h2:text-sm prose-h3:text-sm',
                'prose-ul:my-2 prose-ul:pl-5 prose-li:my-1',
                'prose-ol:my-2 prose-ol:pl-5',
                'prose-li:marker:text-current',
                'prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-xs',
                'prose-pre:bg-muted prose-pre:p-3 prose-pre:rounded prose-pre:overflow-x-auto prose-pre:text-xs',
                'prose-blockquote:border-l-2 prose-blockquote:border-current prose-blockquote:pl-3 prose-blockquote:italic prose-blockquote:my-2',
                'prose-a:text-primary prose-a:underline',
                'prose-strong:font-semibold',
                'prose-em:italic',
                'prose-hr:my-2 prose-hr:border-muted',
                role === 'user'
                    ? 'text-primary-foreground prose-headings:text-primary-foreground prose-a:text-primary-foreground prose-a:opacity-90 prose-code:bg-primary/20 prose-code:text-primary-foreground'
                    : 'text-foreground prose-a:hover:opacity-80',
                className
            )}
        >
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    // Customize inline elements
                    p: ({ node, ...props }) => <p className="mb-2" {...props} />,
                    ul: ({ node, ...props }) => <ul className="list-disc list-inside space-y-1" {...props} />,
                    ol: ({ node, ...props }) => <ol className="list-decimal list-inside space-y-1" {...props} />,
                    li: ({ node, ...props }) => <li className="mb-1" {...props} />,
                    blockquote: ({ node, ...props }) => (
                        <blockquote className="border-l-2 border-current pl-3 italic my-2 opacity-80" {...props} />
                    ),
                    code: ({ node, inline, ...props }: any) =>
                        inline ? (
                            <code className="bg-muted/50 px-1.5 py-0.5 rounded text-xs font-mono" {...props} />
                        ) : (
                            <code className="font-mono" {...props} />
                        ),
                    pre: ({ node, ...props }) => (
                        <pre className="bg-muted p-3 rounded overflow-x-auto text-xs font-mono my-2" {...props} />
                    ),
                    a: ({ node, ...props }) => (
                        <a className="text-primary underline hover:opacity-80 transition-opacity" {...props} />
                    ),
                    h1: ({ node, ...props }) => <h1 className="text-base font-bold my-2" {...props} />,
                    h2: ({ node, ...props }) => <h2 className="text-sm font-bold my-2" {...props} />,
                    h3: ({ node, ...props }) => <h3 className="text-sm font-bold my-1.5" {...props} />,
                    hr: ({ node, ...props }) => <hr className="my-2 border-muted" {...props} />,
                    table: ({ node, ...props }) => (
                        <div className="overflow-x-auto my-2">
                            <table className="text-xs border-collapse border border-muted" {...props} />
                        </div>
                    ),
                    thead: ({ node, ...props }) => <thead className="bg-muted" {...props} />,
                    th: ({ node, ...props }) => <th className="border border-muted p-1 text-left font-semibold" {...props} />,
                    td: ({ node, ...props }) => <td className="border border-muted p-1" {...props} />,
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}
