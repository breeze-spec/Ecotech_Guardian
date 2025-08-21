import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useTranslationHook } from '@/hooks/use-translation';
import { apiRequest } from '@/lib/queryClient';
import { Send, Bot, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: Date;
  language: string;
}

interface AIChatProps {
  sessionId: string;
  className?: string;
}

export function AIChat({ sessionId, className }: AIChatProps) {
  const [message, setMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { t, currentLanguage } = useTranslationHook();

  // Fetch chat messages
  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['/api/chat', sessionId],
    enabled: !!sessionId
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      setIsProcessing(true);
      const response = await apiRequest('POST', `/api/chat/${sessionId}`, {
        content,
        language: currentLanguage
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/chat', sessionId] });
      setMessage('');
    },
    onSettled: () => {
      setIsProcessing(false);
    }
  });

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = () => {
    if (message.trim() && !isProcessing) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const quickQueries = [
    { key: 'show_latest_alerts', text: t('show_latest_alerts') },
    { key: 'compare_counties', text: t('compare_counties') },
    { key: 'generate_summary', text: t('generate_summary') }
  ];

  const handleQuickQuery = (query: string) => {
    setMessage(query);
    sendMessageMutation.mutate(query);
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Chat Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4" data-testid="chat-messages">
          {isLoading ? (
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (messages as ChatMessage[]).length === 0 ? (
            <div className="text-center text-gray-500 dark:text-gray-400 py-8">
              <Bot className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">{t('start_conversation')}</p>
            </div>
          ) : (
            (messages as ChatMessage[]).map((msg: ChatMessage) => (
              <div
                key={msg.id}
                className={cn(
                  "flex space-x-3",
                  msg.role === 'user' && "flex-row-reverse space-x-reverse"
                )}
                data-testid={`message-${msg.role}-${msg.id}`}
              >
                <div className="flex-shrink-0">
                  {msg.role === 'assistant' ? (
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div
                    className={cn(
                      "rounded-lg px-4 py-3 max-w-xs",
                      msg.role === 'assistant' 
                        ? "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white"
                        : "bg-primary text-white ml-auto"
                    )}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {new Date(msg.createdAt).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))
          )}
          
          {/* Processing Indicator */}
          {isProcessing && (
            <div className="flex space-x-3">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1">
                <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 max-w-xs">
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Chat Input */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex space-x-2 mb-3">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={t('ask_placeholder')}
            disabled={isProcessing}
            className="flex-1"
            data-testid="input-chat-message"
          />
          <Button
            onClick={handleSendMessage}
            disabled={!message.trim() || isProcessing}
            size="icon"
            data-testid="button-send-message"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          {quickQueries.map((query) => (
            <Badge
              key={query.key}
              variant="secondary"
              className="cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 text-xs"
              onClick={() => handleQuickQuery(query.text)}
              data-testid={`button-quick-query-${query.key}`}
            >
              {query.text}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}
