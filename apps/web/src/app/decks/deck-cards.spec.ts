import { describe, expect, it } from 'vitest';
import { attachWords, nextCardPosition } from './deck-cards';

describe('deck card display and order',()=>{
  it('matches words by id and keeps unavailable cards visible',()=>{
    const items=[{id:'a',vocabulary_id:'missing',position:0},{id:'b',vocabulary_id:'word',position:4}];
    const word={id:'word',lemma:'learn',definition:'To gain knowledge',part_of_speech:'verb'};
    expect(attachWords(items,[word])).toEqual([{...items[0],word:null},{...items[1],word}]);
  });
  it('uses the highest stored position, including when there are gaps',()=>{
    expect(nextCardPosition([])).toBe(0);
    expect(nextCardPosition([{id:'a',vocabulary_id:'x',position:0},{id:'b',vocabulary_id:'y',position:4}])).toBe(5);
  });
});
