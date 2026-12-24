import type { SupabaseClient } from '@supabase/supabase-js';
import type { VocabularyRepository, VocabularySearch, VocabularyListItem } from '@linguaflow/features/vocabulary';
export class SupabaseVocabularyRepository implements VocabularyRepository {
  constructor(private readonly client: SupabaseClient) {}
  async search(input: VocabularySearch): Promise<{ items: VocabularyListItem[]; total: number }> {
    const from = input.page * input.pageSize; const to = from + input.pageSize - 1;
    let query = this.client.from('vocabulary').select('id,lemma,ipa,part_of_speech,definition,cefr_level',{count:'exact'}).eq('language_id',input.languageId).order('lemma').range(from,to);
    if (input.query) query = query.ilike('lemma',`%${input.query.trim()}%`);
    if (input.cefrLevel) query = query.eq('cefr_level',input.cefrLevel);
    const { data, count, error } = await query; if (error) throw error;
    return { total: count ?? 0, items: (data ?? []).map(row => ({ id: row.id, lemma: row.lemma, ipa: row.ipa, partOfSpeech: row.part_of_speech, definition: row.definition, cefrLevel: row.cefr_level })) };
  }
}
