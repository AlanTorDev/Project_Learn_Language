import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed, TestComponentRenderer } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { Router } from '@angular/router';
import { firstValueFrom, type Observable } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { requireSession } from './auth.guard';

vi.mock('./auth.service',()=>({AuthService:class AuthService {}}));
describe('protected routes',()=>{
  afterEach(()=>{TestBed.resetTestingModule();TestBed.resetTestEnvironment();});
  it('waits for initialization and redirects signed-out visitors with their destination',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    const initialized=signal(false);const session=signal(null);const recovering=signal(false);
    const redirect={url:'/login'};const createUrlTree=vi.fn(()=>redirect);
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{initialized,session,recovering}},{provide:Router,useValue:{createUrlTree}}]});
    const result=TestBed.runInInjectionContext(()=>requireSession({} as never,{url:'/decks/123'} as never)) as Observable<unknown>;
    const pending=firstValueFrom(result);TestBed.tick();expect(createUrlTree).not.toHaveBeenCalled();
    initialized.set(true);TestBed.tick();expect(await pending).toBe(redirect);
    expect(createUrlTree).toHaveBeenCalledWith(['/login'],{queryParams:{returnUrl:'/decks/123'}});
  });
  it('allows an initialized session through',async()=>{
    TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
    TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{initialized:signal(true),session:signal({user:{id:'learner'}}),recovering:signal(false)}},{provide:Router,useValue:{createUrlTree:vi.fn()}}]});
    const result=TestBed.runInInjectionContext(()=>requireSession({} as never,{url:'/dashboard'} as never)) as Observable<unknown>;
    const pending=firstValueFrom(result);TestBed.tick();expect(await pending).toBe(true);
  });
});
