import { useVoiceRecognition } from '@/hooks/use-voice-recognition';
import { useTranslationHook } from '@/hooks/use-translation';
import { Button } from '@/components/ui/button';
import { Mic, MicOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VoiceCommandProps {
  onCommand?: (command: string) => void;
  className?: string;
}

export function VoiceCommand({ onCommand, className }: VoiceCommandProps) {
  const { t } = useTranslationHook();
  const {
    isListening,
    transcript,
    interimTranscript,
    error,
    isSupported,
    toggleListening,
    resetTranscript
  } = useVoiceRecognition({
    continuous: true,
    interimResults: true
  });

  const handleCommand = () => {
    if (transcript && onCommand) {
      onCommand(transcript);
      resetTranscript();
    }
  };

  if (!isSupported) {
    return (
      <div className="text-sm text-gray-500 dark:text-gray-400">
        Voice commands not supported in this browser
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Voice Command Toggle */}
      <div className="flex items-center space-x-4">
        <Button
          onClick={toggleListening}
          variant={isListening ? "destructive" : "default"}
          className={cn(
            "flex items-center space-x-2",
            isListening && "bg-red-500 hover:bg-red-600 animate-pulse"
          )}
          data-testid="button-voice-toggle"
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4" />
              <span className="hidden sm:inline">{t('stop_listening')}</span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              <span className="hidden sm:inline">{t('voice')}</span>
            </>
          )}
        </Button>

        {isListening && (
          <div className="flex items-center space-x-2">
            <div className="flex space-x-1">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="w-1 bg-orange-500 rounded"
                  style={{
                    height: `${Math.random() * 20 + 10}px`,
                    animationDelay: `${i * 0.1}s`
                  }}
                />
              ))}
            </div>
            <span className="text-sm text-orange-600 dark:text-orange-400">
              {t('voice_command_active')}
            </span>
          </div>
        )}
      </div>

      {/* Voice Command Bar */}
      {isListening && (
        <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-orange-900 dark:text-orange-100">
              {t('voice_command_active')}
            </p>
            <p className="text-xs text-orange-700 dark:text-orange-300">
              {t('try_command')}
            </p>
            
            {/* Live Transcript */}
            {(transcript || interimTranscript) && (
              <div className="mt-3 p-2 bg-white dark:bg-gray-800 rounded border">
                <p className="text-sm">
                  <span className="text-gray-900 dark:text-white">{transcript}</span>
                  <span className="text-gray-500 dark:text-gray-400 italic">
                    {interimTranscript}
                  </span>
                </p>
              </div>
            )}

            {/* Execute Command Button */}
            {transcript && (
              <Button 
                onClick={handleCommand}
                size="sm" 
                className="mt-2"
                data-testid="button-execute-command"
              >
                Execute Command
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
          <p className="text-sm text-red-700 dark:text-red-300">
            Voice recognition error: {error}
          </p>
        </div>
      )}
    </div>
  );
}
