import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Injectable, Input, OnChanges, inject, signal } from '@angular/core';

type SpeechState='playing'|'done'|'unsupported'|'no-voice'|'error';
@Injectable({providedIn:'root'})
export class PronunciationService {
 private readonly document=inject(DOCUMENT);private current:{owner:object;notify:(state:SpeechState)=>void}|null=null;
 play(owner:object,text:string,language:string,notify:(state:SpeechState)=>void):void{
  const win=this.document.defaultView;if(!win||!('speechSynthesis' in win)||!('SpeechSynthesisUtterance' in win)){notify('unsupported');return;}
  if(!text.trim()||!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(language)){notify('no-voice');return;}
  const synth=win.speechSynthesis;const prefix=language.toLowerCase().split('-')[0];
  try{const voices=synth.getVoices();const voice=voices.find(item=>item.lang.toLowerCase()===language.toLowerCase())??voices.find(item=>item.lang.toLowerCase().split('-')[0]===prefix);if(voices.length&&!voice){notify('no-voice');return;}
   if(this.current){const previous=this.current;this.current=null;synth.cancel();previous.notify('done');}
   const utterance=new win.SpeechSynthesisUtterance(text.trim());utterance.lang=language;utterance.rate=.9;if(voice)utterance.voice=voice;
   const current={owner,notify};this.current=current;utterance.onend=()=>{if(this.current===current){this.current=null;notify('done');}};utterance.onerror=()=>{if(this.current===current){this.current=null;notify('error');}};notify('playing');synth.speak(utterance);
  }catch{if(this.current?.owner===owner)this.current=null;notify('error');}
 }
 stop(owner:object):void{if(this.current?.owner!==owner)return;const current=this.current;this.current=null;this.document.defaultView?.speechSynthesis.cancel();current.notify('done');}
}

@Component({selector:'lf-pronunciation',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,template:`
<span class="pronunciation-control"><button type="button" class="listen" [disabled]="playing()" [attr.aria-label]="'Listen to ' + word" title="Computer-generated pronunciation" (click)="listen()"><span aria-hidden="true">◖))</span> {{playing() ? 'Playing…' : 'Listen'}}</button>@if(error()){<span class="speech-error" role="status">{{error()}}</span>}</span>`,styles:[`
:host{display:inline-block}.pronunciation-control{display:inline-flex;align-items:center;gap:.5rem;flex-wrap:wrap}.listen{display:inline-flex;align-items:center;gap:.3rem;background:transparent;border:1px solid var(--border);color:var(--accent);padding:.35rem .55rem;border-radius:7px;font-size:.72rem;font-weight:700}.listen span{font-size:.8rem;letter-spacing:-.08em}.speech-error{font-size:.72rem;line-height:1.4;color:#a82b26;max-width:24rem}:host-context([data-theme=dark]) .speech-error{color:#ffb4ad}
`]})
export class PronunciationButtonComponent implements OnChanges {
 @Input({required:true}) word='';@Input({required:true}) language='';readonly playing=signal(false);readonly error=signal<string|null>(null);private readonly speech=inject(PronunciationService);private readonly destroyRef=inject(DestroyRef);private readonly owner={};
 constructor(){this.destroyRef.onDestroy(()=>this.speech.stop(this.owner));}
 ngOnChanges():void{this.speech.stop(this.owner);this.playing.set(false);this.error.set(null);}
 listen():void{this.error.set(null);this.speech.play(this.owner,this.word,this.language,state=>{this.playing.set(state==='playing');if(state==='unsupported')this.error.set('Speech is not supported in this browser.');else if(state==='no-voice')this.error.set('No voice is available for this language.');else if(state==='error')this.error.set('Pronunciation could not be played. Try again.');});}
}
