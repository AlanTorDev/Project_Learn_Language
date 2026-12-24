import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed, TestComponentRenderer } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../core/auth.service';
import { SupabaseClientService } from '../core/supabase-client.service';
import { QuizPageComponent } from './quiz-page.component';
vi.mock('../core/auth.service',()=>({AuthService:class AuthService {}}));
vi.mock('../core/supabase-client.service',()=>({SupabaseClientService:class SupabaseClientService {}}));

describe('quiz experience',()=>{
 afterEach(()=>{TestBed.resetTestingModule();TestBed.resetTestEnvironment();});
 function setup(rpc:ReturnType<typeof vi.fn>){
  TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting(),{teardown:{destroyAfterEach:true}});
  const chain={select:()=>chain,eq:()=>chain,single:vi.fn().mockResolvedValue({data:{id:'english'},error:null})};
  TestBed.configureTestingModule({providers:[provideZonelessChangeDetection(),{provide:DOCUMENT,useValue:{}},{provide:TestComponentRenderer,useValue:{insertRootElement:()=>{},removeAllRootElements:()=>{}}},{provide:AuthService,useValue:{session:signal({user:{id:'learner'}})}},{provide:SupabaseClientService,useValue:{client:{rpc,from:()=>chain}}}]});
  const page=TestBed.runInInjectionContext(()=>new QuizPageComponent());TestBed.tick();return page;
 }
 it('explains unavailable question counts and preserves settings',async()=>{
  const rpc=vi.fn().mockResolvedValue({error:{message:'Not enough published questions for this selection'}});const page=setup(rpc);
  page.count.set(5);page.level.set('A1');await page.start();
  expect(page.error()).toContain('Choose fewer questions or another level');expect(page.count()).toBe(5);expect(page.level()).toBe('A1');
 });
 it('retries result details without submitting the answer again and allows changing settings',async()=>{
  const details=[{question_id:'q',prompt:'Question',explanation:'Explanation',submitted_answer:{optionIndex:0},is_correct:true,options:[]}];
  const rpc=vi.fn().mockResolvedValueOnce({data:{complete:true,score:100},error:null}).mockResolvedValueOnce({error:new Error('offline')}).mockResolvedValueOnce({data:details,error:null});
  const page=setup(rpc);page.attemptId.set('attempt');page.count.set(5);page.level.set('A1');
  await page.answer({question_id:'q',prompt:'Question',question_type:'multiple_choice',explanation:'',options:[]},0);
  expect(page.finished()).toBe(true);expect(page.score()).toBe(100);expect(page.resultsError()).toContain('score was saved');
  await page.loadResults();expect(page.results()).toEqual(details);expect(page.resultsError()).toBeNull();expect(rpc.mock.calls.filter(call=>call[0]==='submit_quiz_answer')).toHaveLength(1);
  page.changeSettings();expect(page.finished()).toBe(false);expect(page.attemptId()).toBeNull();expect(page.count()).toBe(5);expect(page.level()).toBe('A1');
 });
 it('requires a choice and preserves it when submitting fails',async()=>{
  const rpc=vi.fn().mockResolvedValueOnce({error:new Error('offline')}).mockResolvedValueOnce({data:{complete:false},error:null});const page=setup(rpc);
  const first={question_id:'q1',prompt:'First',question_type:'multiple_choice',explanation:'',options:[{id:'a',content:'A',position:0},{id:'b',content:'B',position:1}]};
  const second={...first,question_id:'q2',prompt:'Second'};page.questions.set([first,second]);page.attemptId.set('attempt');
  page.submitAnswer(first);expect(rpc).not.toHaveBeenCalled();page.selectAnswer(4);expect(page.selectedOption()).toBeNull();page.selectAnswer(1);expect(rpc).not.toHaveBeenCalled();
  page.submitAnswer(first);await Promise.resolve();await Promise.resolve();expect(page.selectedOption()).toBe(1);expect(page.index()).toBe(0);expect(page.error()).toContain('could not be saved');
  page.submitAnswer(first);await Promise.resolve();await Promise.resolve();expect(page.index()).toBe(1);expect(page.selectedOption()).toBeNull();
 });
 it('returns to settings after leaving an unfinished quiz without submitting an answer',()=>{
  const rpc=vi.fn();const page=setup(rpc);
  const question={question_id:'q',prompt:'Question',question_type:'multiple_choice',explanation:'',options:[{id:'a',content:'A',position:0}]};
  page.questions.set([question]);page.attemptId.set('attempt');page.count.set(4);page.level.set('A2');page.selectAnswer(0);
  page.confirmLeaving.set(true);page.confirmLeaving.set(false);expect(page.current()).toEqual(question);expect(page.selectedOption()).toBe(0);
  page.confirmLeaving.set(true);page.changeSettings();expect(page.current()).toBeUndefined();expect(page.attemptId()).toBeNull();expect(page.confirmLeaving()).toBe(false);expect(page.count()).toBe(4);expect(page.level()).toBe('A2');expect(rpc).not.toHaveBeenCalled();
 });
 it('discards late quiz results after the signed-in user changes',async()=>{
  let finish!:(value:unknown)=>void;const rpc=vi.fn().mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));const page=setup(rpc);
  const question={question_id:'q',prompt:'Question',question_type:'multiple_choice',explanation:'',options:[{id:'a',content:'A',position:0}]};
  page.questions.set([question]);page.attemptId.set('attempt');page.selectedOption.set(0);
  const pending=page.answer(question,0);expect(page.busy()).toBe(true);
  TestBed.inject(AuthService).session.set({user:{id:'another-learner'}} as never);TestBed.tick();
  finish({data:{complete:true,score:100},error:null});await pending;
  expect(page.questions()).toEqual([]);expect(page.score()).toBeNull();expect(page.finished()).toBe(false);expect(page.busy()).toBe(false);expect(rpc).toHaveBeenCalledTimes(1);
 });
 it('keeps an active quiz when the same user session refreshes',()=>{
  const page=setup(vi.fn());page.attemptId.set('attempt');
  TestBed.inject(AuthService).session.set({user:{id:'learner'}} as never);TestBed.tick();
  expect(page.attemptId()).toBe('attempt');
 });
});
