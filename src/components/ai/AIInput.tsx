import { useState, useRef, type KeyboardEvent, type ChangeEvent } from 'react';
import { Send, Paperclip, X } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface AIInputProps {
  onSend: (message: string) => void;
  onFileUpload: (file: File, prompt?: string) => void;
  disabled?: boolean;
}

export function AIInput({ onSend, onFileUpload, disabled }: AIInputProps) {
  const [value, setValue] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    const trimmed = value.trim();
    
    if (selectedFile) {
      onFileUpload(selectedFile, trimmed || undefined);
      setSelectedFile(null);
      setValue('');
      return;
    }

    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="rounded-lg border border-border bg-surface p-2 focus-within:ring-2 focus-within:ring-primary">
      
      {/* Affichage du fichier sélectionné */}
      {selectedFile && (
        <div className="mb-2 flex items-center gap-2 rounded-md bg-muted p-2 text-sm text-foreground">
          <Paperclip className="h-4 w-4 text-muted-foreground" />
          <span className="flex-1 truncate font-medium">{selectedFile.name}</span>
          <button 
            type="button" 
            onClick={() => setSelectedFile(null)} 
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <div className="pb-1">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept=".pdf,.docx,.txt"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
              'text-muted-foreground hover:bg-muted',
              'disabled:cursor-not-allowed disabled:opacity-50'
            )}
            title="Joindre un document"
          >
            <Paperclip className="h-4 w-4" />
          </button>
        </div>

        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={selectedFile ? "Ajoutez une question (ex: fais un résumé...) ou envoyez directement" : "Posez une question à l'IA..."}
          rows={1}
          disabled={disabled}
          className={cn(
            'max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-foreground placeholder:text-muted-foreground',
            'focus:outline-none disabled:opacity-50'
          )}
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={disabled || (!value.trim() && !selectedFile)}
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
            'bg-primary text-white hover:bg-primary-hover',
            'disabled:cursor-not-allowed disabled:opacity-50'
          )}
          aria-label="Envoyer"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}