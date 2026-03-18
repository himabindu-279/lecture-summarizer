const languageDefinitions = [
  { label: 'English', code: 'en', aliases: ['english', 'en'] },
  { label: 'Hindi', code: 'hi', aliases: ['hindi', 'hi'] },
  { label: 'Telugu', code: 'te', aliases: ['telugu', 'te'] },
  { label: 'Tamil', code: 'ta', aliases: ['tamil', 'ta'] },
  { label: 'Spanish', code: 'es', aliases: ['spanish', 'es', 'espanol', 'español'] },
  { label: 'French', code: 'fr', aliases: ['french', 'fr', 'francais', 'français'] },
  { label: 'German', code: 'de', aliases: ['german', 'de', 'deutsch'] },
  { label: 'Italian', code: 'it', aliases: ['italian', 'it', 'italiano'] },
  { label: 'Portuguese', code: 'pt', aliases: ['portuguese', 'pt', 'portugues', 'português'] },
  { label: 'Russian', code: 'ru', aliases: ['russian', 'ru', 'русский'] },
  { label: 'Arabic', code: 'ar', aliases: ['arabic', 'ar', 'العربية'] },
  { label: 'Chinese', code: 'zh-cn', aliases: ['chinese', 'zh', 'zh-cn', '中文'] },
  { label: 'Japanese', code: 'ja', aliases: ['japanese', 'ja', '日本語'] },
  { label: 'Korean', code: 'ko', aliases: ['korean', 'ko', '한국어'] },
] as const;

const languageAliasLookup = new Map<string, (typeof languageDefinitions)[number]>();

for (const language of languageDefinitions) {
  for (const alias of language.aliases) {
    languageAliasLookup.set(alias.toLowerCase(), language);
  }
}

export function normalizeLanguage(language: string | undefined): string {
  if (!language || !language.trim()) {
    return 'English';
  }

  const key = language.trim().toLowerCase();
  return languageAliasLookup.get(key)?.label ?? 'English';
}

export function toLanguageCode(language: string | undefined): string {
  if (!language || !language.trim()) {
    return 'en';
  }

  const key = language.trim().toLowerCase();
  return languageAliasLookup.get(key)?.code ?? 'en';
}

export function isEnglishLanguage(language: string | undefined): boolean {
  return toLanguageCode(language) === 'en';
}

export function deriveLectureTitle(input: { title?: string; sourceLabel: string }): string {
  if (input.title?.trim()) {
    return input.title.trim();
  }

  return input.sourceLabel.length > 72 ? `${input.sourceLabel.slice(0, 69)}...` : input.sourceLabel;
}