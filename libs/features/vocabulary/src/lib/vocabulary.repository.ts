export interface VocabularyListItem { id: string; lemma: string; ipa: string | null; partOfSpeech: string | null; definition: string; cefrLevel: string | null; }
export interface VocabularySearch { languageId: string; query?: string; cefrLevel?: string; page: number; pageSize: number; }
export interface VocabularyRepository { search(input: VocabularySearch): Promise<{ items: VocabularyListItem[]; total: number }>; }
