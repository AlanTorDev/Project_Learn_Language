import { z } from 'zod';
export const supabaseEnvironmentSchema = z.object({ url: z.url(), anonKey: z.string().min(1) });
export const ipcChannelSchema = z.enum(['desktop:sync-status', 'desktop:sync-now']);
export const syncRequestSchema = z.object({ accountId: z.uuid() });
const optionalPersonalText = (max:number) => z.string().trim().max(max).transform(value=>value || null);
export const personalVocabularySchema = z.object({
  lemma:z.string().trim().min(1).max(160),
  definition:z.string().trim().min(1).max(1000),
  partOfSpeech:optionalPersonalText(80),
  ipa:optionalPersonalText(120),
  cefrLevel:z.enum(['','A1','A2','B1','B2','C1','C2']).transform(value=>value || null)
});
