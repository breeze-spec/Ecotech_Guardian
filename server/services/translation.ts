import { Translate } from '@google-cloud/translate/build/src/v2';
import { storage } from '../storage';

// Initialize Google Translate client
let translate: Translate | null = null;

try {
  translate = new Translate({
    key: process.env.GOOGLE_TRANSLATE_API_KEY || process.env.GOOGLE_TRANSLATE_KEY || ""
  });
} catch (error) {
  console.warn('Google Translate API not configured, using fallback translations');
}

export async function translateText(
  text: string,
  targetLanguage: string,
  sourceLanguage = 'en'
): Promise<string> {
  if (sourceLanguage === targetLanguage) {
    return text;
  }

  // First try stored translations
  const storedTranslation = await storage.getTranslation(text.toLowerCase(), targetLanguage);
  if (storedTranslation) {
    return storedTranslation.value;
  }

  // If Google Translate is available, use it
  if (translate) {
    try {
      const [translation] = await translate.translate(text, {
        from: sourceLanguage,
        to: targetLanguage
      });
      
      // Store the translation for future use
      await storage.createTranslation({
        key: text.toLowerCase(),
        language: targetLanguage,
        value: translation,
        category: 'auto'
      });
      
      return translation;
    } catch (error) {
      console.error('Translation error:', error);
    }
  }
  
  return text; // Return original if translation fails
}

export async function translateObject(
  obj: Record<string, any>,
  targetLanguage: string,
  fieldsToTranslate: string[]
): Promise<Record<string, any>> {
  const translated = { ...obj };
  
  for (const field of fieldsToTranslate) {
    if (obj[field]) {
      translated[field] = await translateText(obj[field], targetLanguage);
    }
  }
  
  return translated;
}

export function getLanguageCode(language: string): string {
  const languageCodes: Record<string, string> = {
    'en': 'en',
    'sw': 'sw', // Swahili
    'ki': 'ki', // Kikuyu 
    'luo': 'luo' // Luo
  };
  
  return languageCodes[language] || 'en';
}

export async function getTranslations(language: string, category?: string) {
  return await storage.getTranslations(language, category);
}
