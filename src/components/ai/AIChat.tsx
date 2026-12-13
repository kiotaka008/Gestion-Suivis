import { useEffect, useRef } from 'react';
import { AIMessage } from './AIMessage';
import { AIInput } from './AIInput';
import { AILoading } from './AILoading';
import type { AIMessageType } from '../../services/aiService';

export interface AIChatProps {
  messages: AIMessageType[];
  isLoading: boolean;
  onSend: (message: string) => void;
  onDocumentUpload: (file: File, prompt?: string) => Promise<void>;
  onImageUpload: (file: File, prompt?: string) => Promise<void>; // Nouvelle prop
}

export function AIChat({ messages, isLoading, onSend, onDocumentUpload, onImageUpload }: AIChatProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <div className="flex h-[calc(100vh-220px)] flex-col rounded-lg border border-border bg-background">
      <div className="flex-1 space-y-4 overflow-y-auto p-4 md:p-6">
        {messages.map((message) => (
          <AIMessage key={message.id} message={message} />
        ))}
        {isLoading && <AILoading />}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border p-3 md:p-4">
        <AIInput 
          onSend={onSend} 
          disabled={isLoading} 
          onFileUpload={onDocumentUpload}
          onImageUpload={onImageUpload} // <-- Ajout
        />
        <p className="mt-2 text-center text-xs text-muted-foreground">
          L'IA peut faire des erreurs. Vérifiez les informations importantes.
        </p>
      </div>
    </div>
  );
}