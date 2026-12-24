import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { createEnvironmentInjector, Injector, runInInjectionContext } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';
import { PronunciationService } from './pronunciation.component';

describe('pronunciation',()=>{
 it('uses a matching language voice and reports when speech ends',()=>{
  class FakeUtterance {lang='';rate=1;voice:unknown;onend:(()=>void)|null=null;onerror:(()=>void)|null=null;constructor(readonly text:string){}}
  const voices=[{lang:'en-US',name:'English'},{lang:'vi-VN',name:'Vietnamese'}];const speak=vi.fn();const cancel=vi.fn();
  const document={defaultView:{SpeechSynthesisUtterance:FakeUtterance,speechSynthesis:{getVoices:()=>voices,speak,cancel}}};
  const injector=createEnvironmentInjector([{provide:DOCUMENT,useValue:document}],Injector.NULL);
  const service=runInInjectionContext(injector,()=>new PronunciationService());const states=vi.fn();
  service.play({},' curious ','en',states);
  const utterance=speak.mock.calls[0]?.[0] as FakeUtterance;
  expect(utterance.text).toBe('curious');expect(utterance.voice).toBe(voices[0]);expect(utterance.lang).toBe('en');expect(states).toHaveBeenCalledWith('playing');
  utterance.onend?.();expect(states).toHaveBeenLastCalledWith('done');injector.destroy();
 });
 it('reports unsupported speech and does not play an unrelated language',()=>{
  const notify=vi.fn();const unsupported=createEnvironmentInjector([{provide:DOCUMENT,useValue:{defaultView:{}}}],Injector.NULL);
  runInInjectionContext(unsupported,()=>new PronunciationService()).play({},'hello','en',notify);
  expect(notify).toHaveBeenCalledWith('unsupported');unsupported.destroy();
  const speak=vi.fn();const document={defaultView:{SpeechSynthesisUtterance:class {},speechSynthesis:{getVoices:()=>[{lang:'vi-VN'}],speak}}};
  const injector=createEnvironmentInjector([{provide:DOCUMENT,useValue:document}],Injector.NULL);
  runInInjectionContext(injector,()=>new PronunciationService()).play({},'hello','en',notify);
  expect(notify).toHaveBeenLastCalledWith('no-voice');expect(speak).not.toHaveBeenCalled();injector.destroy();
 });
});
