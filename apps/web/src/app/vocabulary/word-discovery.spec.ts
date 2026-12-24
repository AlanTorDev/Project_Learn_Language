import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed, TestComponentRenderer } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../core/auth.service';
import { SupabaseClientService } from '../core/supabase-client.service';
import { WordDiscoveryComponent } from './word-discovery.component';
vi.mock('../core/auth.service',()=>({AuthService:class AuthService {}}));
vi.mock('../core/supabase-client.service',()=>({SupabaseClientService:class SupabaseClientService {}}));

describe('dictionary discovery',()=>{
 afterEach(()=>{TestBed.resetTestingModule();TestBed.resetTestEnvironment();vi.unstubAllGlobals();});
 it('looks up a word, shows Vietnamese and saves its attribution and example',async()=>{
  TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
  const session=signal({user:{id:'learner'}});
  const result=Promise.resolve({data:[],error:null});
  const builder={select:()=>builder,eq:()=>builder,order:()=>builder,then:result.then.bind(result)};
  const deckId='11111111-2222-4333-8444-555555555555';
  const rpc=vi.fn().mockResolvedValue({data:{added:true,deckName:'My words',deckId},error:null});
  const fetchMock=vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({word:'curious',entries:[{pronunciations:[{ipa:'/test/'}],partsOfSpeech:[{partOfSpeech:'adjective',senses:[{definition:'Eager to learn',examples:[{text:'A curious learner.'}]}]}]}]})}).mockResolvedValueOnce({ok:true,json:async()=>({translations:[{languageCode:'vi',translation:'tò mò',partOfSpeech:'adjective'}]})});
  vi.stubGlobal('fetch',fetchMock);
  TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{from:()=>builder,rpc}}}]});
  const page=TestBed.runInInjectionContext(()=>new WordDiscoveryComponent());page.languageId='english';page.languageCode='en';TestBed.tick();await Promise.resolve();await Promise.resolve();
  await page.lookup('curious');const entry=page.result();expect(entry?.translations[0]?.translation).toBe('tò mò');expect(entry?.example).toBe('A curious learner.');
  page.selectTranslation({target:{value:'0'}} as unknown as Event);
  await page.saveDictionary(entry!);expect(rpc).toHaveBeenCalledWith('save_word_to_deck',expect.objectContaining({target_deck_id:null,word:'curious',vietnamese:'tò mò',example_sentence:'A curious learner.',source_url:'https://en.wiktionary.org/wiki/curious'}));
  expect(page.status()).toContain('added to My words');expect(page.savedDeckId()).toBe(deckId);
  session.set(null as unknown as {user:{id:string}});TestBed.tick();expect(page.savedDeckId()).toBeNull();expect(page.status()).toBeNull();
 });
 it('switches meanings and leaves Vietnamese unselected until the learner chooses',async()=>{
  TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
  const session=signal(null);const fetchMock=vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({word:'light',entries:[{partsOfSpeech:[{partOfSpeech:'noun',senses:[{definition:'Visible illumination',examples:[{text:'The light is bright.'}]}]},{partOfSpeech:'adjective',senses:[{definition:'Not heavy',examples:[{text:'A light bag.'}]}]}]}]})}).mockResolvedValueOnce({ok:true,json:async()=>({translations:[{languageCode:'vi',translation:'ánh sáng',partOfSpeech:'noun'},{languageCode:'vi',translation:'nhẹ',partOfSpeech:'adjective'}]})});
  vi.stubGlobal('fetch',fetchMock);
  TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:null}}]});
  const page=TestBed.runInInjectionContext(()=>new WordDiscoveryComponent());page.languageCode='en';TestBed.tick();await page.lookup('light');
  expect(page.result()?.meanings).toHaveLength(2);expect(page.result()?.translations[0]?.translation).toBe('ánh sáng');expect(page.selectedTranslation()).toBe(-1);
  page.selectMeaning(1);expect(page.result()?.definition).toBe('Not heavy');expect(page.result()?.example).toBe('A light bag.');expect(page.result()?.translations[0]?.translation).toBe('nhẹ');expect(page.selectedTranslation()).toBe(-1);
 });
 it('saves the selected meaning and example with an explicitly chosen translation',async()=>{
  TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
  const session=signal({user:{id:'learner'}});const result=Promise.resolve({data:[],error:null});
  const builder={select:()=>builder,eq:()=>builder,order:()=>builder,then:result.then.bind(result)};const rpc=vi.fn().mockResolvedValue({data:{added:true,deckName:'My words'},error:null});
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({word:'light',entries:[{partsOfSpeech:[{partOfSpeech:'noun',senses:[{definition:'Visible illumination'}]},{partOfSpeech:'adjective',senses:[{definition:'Not heavy',examples:[{text:'A light bag.'}]}]}]}]})}).mockResolvedValueOnce({ok:true,json:async()=>({translations:[{languageCode:'vi',translation:'nhẹ',partOfSpeech:'adjective'}]})}));
  TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{from:()=>builder,rpc}}}]});
  const page=TestBed.runInInjectionContext(()=>new WordDiscoveryComponent());page.languageId='english';page.languageCode='en';TestBed.tick();await Promise.resolve();await Promise.resolve();await page.lookup('light');
  page.selectMeaning(1);page.selectTranslation({target:{value:'0'}} as unknown as Event);await page.saveDictionary(page.result()!);
  expect(rpc).toHaveBeenCalledWith('save_word_to_deck',expect.objectContaining({definition:'Not heavy',word_type:'adjective',vietnamese:'nhẹ',example_sentence:'A light bag.'}));
 });
 it('reports a missing dictionary entry without trying to parse a 404',async()=>{
  TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
  const session=signal(null);vi.stubGlobal('fetch',vi.fn().mockResolvedValue({status:404,ok:false}));
  TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:null}}]});
  const page=TestBed.runInInjectionContext(()=>new WordDiscoveryComponent());page.languageCode='en';TestBed.tick();await page.lookup('unknown');
  expect(page.lookupError()).toContain('No dictionary entry');expect(page.result()).toBeNull();
 });
});
