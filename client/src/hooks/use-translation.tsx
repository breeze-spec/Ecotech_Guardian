import { useTranslation } from 'react-i18next';
import { useState, useCallback } from 'react';
import { apiRequest } from '@/lib/queryClient';

export function useTranslationHook() {
  const { t, i18n } = useTranslation();
  const [isTranslating, setIsTranslating] = useState(false);

  const translateText = useCallback(async (
    text: string, 
    targetLanguage: string, 
    sourceLanguage = 'en'
  ): Promise<string> => {
    if (sourceLanguage === targetLanguage) {
      return text;
    }

    setIsTranslating(true);
    try {
      const response = await apiRequest('POST', '/api/translate', {
        text,
        targetLanguage,
        sourceLanguage
      });
      
      const data = await response.json();
      return data.translated;
    } catch (error) {
      console.error('Translation error:', error);
      return text; // Return original text if translation fails
    } finally {
      setIsTranslating(false);
    }
  }, []);

  const changeLanguage = useCallback(async (language: string) => {
    await i18n.changeLanguage(language);
    
    // Broadcast language change via WebSocket if available
    if (typeof window !== 'undefined' && window.WebSocket) {
      try {
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/ws`;
        const ws = new WebSocket(wsUrl);
        
        ws.onopen = () => {
          ws.send(JSON.stringify({
            type: 'language_change',
            language
          }));
          ws.close();
        };
      } catch (error) {
        console.error('WebSocket language broadcast error:', error);
      }
    }
  }, [i18n]);

  const getCurrentLanguage = useCallback(() => {
    return i18n.language;
  }, [i18n]);

  const getSupportedLanguages = useCallback(() => {
    return [
      { code: 'en', name: 'English', flag: '🇬🇧' },
      { code: 'sw', name: 'Kiswahili', flag: '🇰🇪' },
      { code: 'ki', name: 'Kikuyu', flag: '🇰🇪' },
      { code: 'luo', name: 'Dholuo', flag: '🇰🇪' }
    ];
  }, []);

  return {
    t,
    translateText,
    changeLanguage,
    getCurrentLanguage,
    getSupportedLanguages,
    isTranslating,
    currentLanguage: i18n.language
  };
}
