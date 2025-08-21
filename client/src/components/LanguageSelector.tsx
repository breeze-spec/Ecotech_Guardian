import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslationHook } from '@/hooks/use-translation';

export function LanguageSelector() {
  const { currentLanguage, changeLanguage, getSupportedLanguages } = useTranslationHook();
  const languages = getSupportedLanguages();

  return (
    <Select value={currentLanguage} onValueChange={changeLanguage}>
      <SelectTrigger className="w-[180px] bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {languages.map((lang) => (
          <SelectItem key={lang.code} value={lang.code}>
            <span className="flex items-center space-x-2">
              <span>{lang.flag}</span>
              <span>{lang.name}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
