import { describe, expect, it } from 'vitest';
import { personalVocabularySchema } from './index';

describe('personal vocabulary validation',()=>{
  const valid={lemma:'  curious  ',definition:'  Wanting to know more  ',partOfSpeech:' adjective ',ipa:' ',cefrLevel:'B1'};
  it('trims text and stores optional blanks as null',()=>{
    expect(personalVocabularySchema.parse(valid)).toEqual({lemma:'curious',definition:'Wanting to know more',partOfSpeech:'adjective',ipa:null,cefrLevel:'B1'});
  });
  it('rejects whitespace-only required fields and unsupported CEFR levels',()=>{
    expect(personalVocabularySchema.safeParse({...valid,lemma:'  '}).success).toBe(false);
    expect(personalVocabularySchema.safeParse({...valid,definition:'  '}).success).toBe(false);
    expect(personalVocabularySchema.safeParse({...valid,cefrLevel:'B3'}).success).toBe(false);
  });
  it('rejects entries beyond the supported length',()=>{
    expect(personalVocabularySchema.safeParse({...valid,lemma:'a'.repeat(161)}).success).toBe(false);
    expect(personalVocabularySchema.safeParse({...valid,definition:'a'.repeat(1001)}).success).toBe(false);
  });
});
