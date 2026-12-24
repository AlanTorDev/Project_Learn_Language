import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed, TestComponentRenderer } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ActivatedRoute } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../core/auth.service';
import { SupabaseClientService } from '../core/supabase-client.service';
import { DeckDetailPageComponent } from './deck-detail-page.component';

vi.mock('../core/auth.service',()=>({AuthService:class AuthService {}}));
vi.mock('../core/supabase-client.service',()=>({SupabaseClientService:class SupabaseClientService {}}));

describe('deck word search',()=>{
  afterEach(()=>{TestBed.resetTestingModule();TestBed.resetTestEnvironment();vi.unstubAllGlobals();});
  it('filters personal words by the signed-in owner before limiting results',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const session=signal({user:{id:'learner'}});
    const result=Promise.resolve({data:[],error:null});
    const builder={select:vi.fn(()=>builder),eq:vi.fn(()=>builder),ilike:vi.fn(()=>builder),order:vi.fn(()=>builder),limit:vi.fn(()=>builder),then:result.then.bind(result)};
    vi.stubGlobal('FormData',class {get(name:string){return name==='query'?' curious ':name==='source'?'personal':null;}});
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:ActivatedRoute,useValue:{snapshot:{paramMap:{get:()=>null}}}},{provide:AuthService,useValue:{session}},{provide:SupabaseClientService,useValue:{client:{from:vi.fn(()=>builder)}}}]});
    const page=TestBed.runInInjectionContext(()=>new DeckDetailPageComponent());TestBed.tick();
    page.deck.set({id:'deck',name:'My deck',language_id:'english'});
    await page.search({preventDefault:vi.fn(),currentTarget:{}} as unknown as SubmitEvent);
    expect(builder.eq).toHaveBeenCalledWith('language_id','english');
    expect(builder.eq).toHaveBeenCalledWith('owner_id','learner');
    expect(builder.eq).toHaveBeenCalledWith('origin','user');
    expect(builder.ilike).toHaveBeenCalledWith('lemma','%curious%');
    expect(builder.limit).toHaveBeenCalledWith(15);
    expect(page.searched()).toBe(true);
  });
});
