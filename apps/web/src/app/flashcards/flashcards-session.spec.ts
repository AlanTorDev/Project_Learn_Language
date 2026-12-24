import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed, TestComponentRenderer } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ActivatedRoute } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../core/auth.service';
import { SupabaseClientService } from '../core/supabase-client.service';
import { FlashcardsPageComponent } from './flashcards-page.component';

vi.mock('../core/auth.service',()=>({AuthService:class AuthService {}}));
vi.mock('../core/supabase-client.service',()=>({SupabaseClientService:class SupabaseClientService {}}));

describe('flashcard review session',()=>{
  afterEach(()=>{TestBed.resetTestingModule();TestBed.resetTestEnvironment();});
  it('counts saved reviews and checks the server again when requested',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const session=signal<{user:{id:string}}|null>({user:{id:'learner'}});
    const card={item_id:'card',lemma:'learn',ipa:null,definition:'To gain knowledge',translation:null,due_at:'2026-01-01'};
    const rpc=vi.fn().mockResolvedValueOnce({data:[card],error:null}).mockResolvedValueOnce({error:null}).mockResolvedValueOnce({data:[],error:null});
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();
    await Promise.resolve();await Promise.resolve();
    expect(page.card()).toEqual(card);
    await page.review('good');
    expect(page.index()).toBe(1);expect(page.card()).toBeUndefined();
    await page.load();
    expect(rpc).toHaveBeenLastCalledWith('get_due_flashcards');
    expect(page.index()).toBe(0);expect(page.cards()).toEqual([]);
  });
  it('does not count a failed review',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const session=signal({user:{id:'learner'}});
    const rpc=vi.fn().mockResolvedValueOnce({data:[],error:null}).mockResolvedValueOnce({error:new Error('offline')});
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();await Promise.resolve();await Promise.resolve();
    page.cards.set([{item_id:'card',lemma:'learn',ipa:null,definition:'To gain knowledge',translation:null,due_at:'2026-01-01'}]);page.revealed.set(true);
    await page.review('good');
    expect(page.index()).toBe(0);expect(page.revealed()).toBe(true);expect(page.error()).toContain('could not be saved');
  });
  it('practises saved cards without submitting a scheduled review',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const session=signal<{user:{id:string}}|null>({user:{id:'learner'}});
    const card={item_id:'card',lemma:'learn',ipa:null,definition:'To gain knowledge',translation:'học',due_at:null};
    const rpc=vi.fn().mockResolvedValueOnce({data:[],error:null}).mockResolvedValueOnce({data:[card],error:null}).mockResolvedValueOnce({data:[card],error:null});
    const decks=Promise.resolve({data:[{id:'deck-one',name:'My words'}],error:null});
    const builder={select:()=>builder,eq:()=>builder,order:()=>builder,then:decks.then.bind(decks)};
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc,from:()=>builder}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();await Promise.resolve();await Promise.resolve();
    page.selectMode('practice');TestBed.tick();await Promise.resolve();await Promise.resolve();
    expect(page.mode()).toBe('practice');expect(page.card()).toEqual(card);
    await page.review('good');expect(rpc).toHaveBeenCalledTimes(2);
    page.revealed.set(true);page.nextPractice();expect(page.index()).toBe(1);expect(page.revealed()).toBe(false);
    page.restartPractice();expect(page.index()).toBe(0);
    expect(rpc).toHaveBeenLastCalledWith('get_practice_cards_for_deck',{target_deck_id:null});
    page.changeDeck({target:{value:'deck-one'}} as unknown as Event);await Promise.resolve();await Promise.resolve();
    expect(rpc).toHaveBeenLastCalledWith('get_practice_cards_for_deck',{target_deck_id:'deck-one'});
    expect(page.index()).toBe(0);expect(page.selectedDeck()).toBe('deck-one');
  });
  it('opens a linked deck directly in practice mode',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const deckId='11111111-2222-4333-8444-555555555555';const session=signal({user:{id:'learner'}});
    const rpc=vi.fn().mockResolvedValue({data:[],error:null});
    const result=Promise.resolve({data:[{id:deckId,name:'My words'}],error:null});
    const builder={select:()=>builder,eq:()=>builder,order:()=>builder,then:result.then.bind(result)};
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:ActivatedRoute,useValue:{snapshot:{queryParamMap:{get:()=>deckId}}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc,from:()=>builder}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();await Promise.resolve();await Promise.resolve();
    expect(page.mode()).toBe('practice');expect(page.selectedDeck()).toBe(deckId);
    expect(rpc).toHaveBeenCalledWith('get_practice_cards_for_deck',{target_deck_id:deckId});
  });
  it('opens all saved cards directly in practice mode',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const session=signal({user:{id:'learner'}});const rpc=vi.fn().mockResolvedValue({data:[],error:null});
    const result=Promise.resolve({data:[],error:null});const builder={select:()=>builder,eq:()=>builder,order:()=>builder,then:result.then.bind(result)};
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:ActivatedRoute,useValue:{snapshot:{queryParamMap:{get:(key:string)=>key==='practice'?'1':null}}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc,from:()=>builder}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();await Promise.resolve();await Promise.resolve();
    expect(page.mode()).toBe('practice');expect(rpc).toHaveBeenCalledWith('get_practice_cards_for_deck',{target_deck_id:null});
  });
  it('shuffles practice cards and resets the session without changing review schedules',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const session=signal({user:{id:'learner'}});const rpc=vi.fn().mockResolvedValue({data:[],error:null});
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();await Promise.resolve();await Promise.resolve();
    const cards=['one','two','three'].map(item_id=>({item_id,lemma:item_id,ipa:null,definition:item_id,translation:null,due_at:null}));
    page.mode.set('practice');page.cards.set(cards);page.index.set(1);page.revealed.set(true);
    const random=vi.spyOn(Math,'random').mockReturnValue(0);page.shufflePractice();random.mockRestore();
    expect(page.cards().map(card=>card.item_id)).toEqual(['two','three','one']);expect(page.index()).toBe(0);expect(page.revealed()).toBe(false);expect(rpc).toHaveBeenCalledTimes(1);
    page.mode.set('due');page.shufflePractice();expect(page.cards().map(card=>card.item_id)).toEqual(['two','three','one']);
  });
  it('falls back to all cards with a notice when a linked deck is unavailable',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const deckId='11111111-2222-4333-8444-555555555555';const session=signal({user:{id:'learner'}});
    const rpc=vi.fn().mockResolvedValue({data:[],error:null});const result=Promise.resolve({data:[],error:null});
    const builder={select:()=>builder,eq:()=>builder,order:()=>builder,then:result.then.bind(result)};
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:ActivatedRoute,useValue:{snapshot:{queryParamMap:{get:()=>deckId}}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc,from:()=>builder}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();await Promise.resolve();await Promise.resolve();await Promise.resolve();
    expect(page.selectedDeck()).toBe('');expect(page.deckNotice()).toContain('unavailable');
    expect(rpc).toHaveBeenLastCalledWith('get_practice_cards_for_deck',{target_deck_id:null});
  });
  it('loads an example and source only when the card is revealed',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const session=signal({user:{id:'learner'}});const card={item_id:'card',lemma:'learn',ipa:null,definition:'To gain knowledge',translation:'học',due_at:null};
    const rpc=vi.fn().mockResolvedValue({data:[card],error:null});
    const result={data:{vocabulary:{languages:{code:'en'},vocabulary_examples:[{sentence:'I learn every day.',translation:'Tôi học mỗi ngày.'}],vocabulary_sources:{source_url:'https://en.wiktionary.org/wiki/learn'}}},error:null};
    const chain={select:vi.fn(()=>chain),eq:vi.fn(()=>chain),maybeSingle:vi.fn().mockResolvedValue(result)};const from=vi.fn(()=>chain);
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc,from}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();await Promise.resolve();await Promise.resolve();
    expect(from).not.toHaveBeenCalled();page.showMeaning();await Promise.resolve();await Promise.resolve();
    expect(chain.eq).toHaveBeenCalledWith('id','card');
    expect(page.context()?.languageCode).toBe('en');expect(page.context()?.example?.sentence).toBe('I learn every day.');expect(page.context()?.sourceUrl).toBe('https://en.wiktionary.org/wiki/learn');
  });
  it('does not show a late example on the next card',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const session=signal({user:{id:'learner'}});const cards=[{item_id:'first',lemma:'one',ipa:null,definition:'First',translation:null,due_at:null},{item_id:'second',lemma:'two',ipa:null,definition:'Second',translation:null,due_at:null}];
    let finish!:(result:unknown)=>void;const chain={select:()=>chain,eq:()=>chain,maybeSingle:()=>new Promise(resolve=>{finish=resolve;})};
    const rpc=vi.fn().mockResolvedValue({data:[],error:null});
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc,from:()=>chain}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();await Promise.resolve();await Promise.resolve();page.mode.set('practice');page.cards.set(cards);
    page.showMeaning();page.nextPractice();finish({data:{vocabulary:{vocabulary_examples:[{sentence:'Old example',translation:null}],vocabulary_sources:null}},error:null});await Promise.resolve();await Promise.resolve();
    expect(page.card()?.item_id).toBe('second');expect(page.context()).toBeNull();expect(page.contextLoading()).toBe(false);
  });
  it('supports practice shortcuts while ignoring form fields and modified keys',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const session=signal({user:{id:'learner'}});const cards=[{item_id:'first',lemma:'one',ipa:null,definition:'First',translation:null,due_at:null},{item_id:'second',lemma:'two',ipa:null,definition:'Second',translation:null,due_at:null}];
    const rpc=vi.fn().mockResolvedValue({data:cards,error:null});const chain={select:()=>chain,eq:()=>chain,maybeSingle:vi.fn().mockResolvedValue({data:{vocabulary:null},error:null})};
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc,from:()=>chain}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();await Promise.resolve();await Promise.resolve();page.mode.set('practice');
    const key=(value:string,options:Record<string,unknown>={})=>({key:value,target:null,preventDefault:vi.fn(),...options}) as unknown as KeyboardEvent;
    const space=key(' ');page.onStudyKey(space);expect(page.revealed()).toBe(true);expect(space.preventDefault).toHaveBeenCalled();
    const typing=key('ArrowRight',{target:{closest:()=>({})}});page.onStudyKey(typing);expect(page.index()).toBe(0);expect(typing.preventDefault).not.toHaveBeenCalled();
    page.onStudyKey(key('ArrowRight',{ctrlKey:true}));page.onStudyKey(key('ArrowRight',{repeat:true}));expect(page.index()).toBe(0);
    const next=key('ArrowRight');page.onStudyKey(next);expect(page.index()).toBe(1);expect(page.revealed()).toBe(false);expect(next.preventDefault).toHaveBeenCalled();
    page.onStudyKey(key('ArrowLeft'));expect(page.index()).toBe(0);page.mode.set('due');page.onStudyKey(key('ArrowRight'));expect(page.index()).toBe(0);
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it('accepts a rating shortcut only on a revealed due card with card focus',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const session=signal({user:{id:'learner'}});const card={item_id:'one',lemma:'one',ipa:null,definition:'First',translation:null,due_at:null};
    const rpc=vi.fn().mockResolvedValueOnce({data:[card],error:null}).mockResolvedValueOnce({error:null});
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{rpc}}}]});
    const page=TestBed.runInInjectionContext(()=>new FlashcardsPageComponent());TestBed.tick();await Promise.resolve();await Promise.resolve();
    const target={closest:(selector:string)=>selector==='.study-card'?{}:null};const event={key:'3',target,preventDefault:vi.fn()} as unknown as KeyboardEvent;
    page.onStudyKey(event);expect(rpc).toHaveBeenCalledTimes(1);page.revealed.set(true);
    page.onStudyKey({...event,target:null} as KeyboardEvent);expect(rpc).toHaveBeenCalledTimes(1);
    page.onStudyKey(event);await Promise.resolve();await Promise.resolve();
    expect(rpc).toHaveBeenLastCalledWith('submit_flashcard_review',{target_item_id:'one',input_rating:'good',input_elapsed_ms:null});expect(page.index()).toBe(1);expect(event.preventDefault).toHaveBeenCalled();
  });
});
