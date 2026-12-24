export interface DeckWord { id:string; lemma:string; definition:string; part_of_speech:string|null; }
export interface DeckCardRecord { id:string; vocabulary_id:string; position:number; }
export interface DeckCard extends DeckCardRecord { word:DeckWord|null; }

export function attachWords(items:DeckCardRecord[],words:DeckWord[]):DeckCard[] {
  const byId=new Map(words.map(word=>[word.id,word]));
  return items.map(item=>({...item,word:byId.get(item.vocabulary_id)??null}));
}
export function nextCardPosition(items:DeckCardRecord[]):number {
  return items.reduce((max,item)=>Math.max(max,item.position),-1)+1;
}
