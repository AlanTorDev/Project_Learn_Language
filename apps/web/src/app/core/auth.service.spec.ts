import '@angular/compiler';
import { createEnvironmentInjector, Injector, runInInjectionContext } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService, authErrorMessage } from './auth.service';
import { SupabaseClientService } from './supabase-client.service';

vi.mock('./supabase-client.service',()=>({SupabaseClientService:class SupabaseClientService {}}));

describe('email sign-in',()=>{
  it('gives actionable messages without exposing raw server errors',()=>{
    expect(authErrorMessage({code:'over_email_send_rate_limit',status:429},'signup')).toContain('wait');
    expect(authErrorMessage({code:'user_already_exists'},'signup')).toContain('Forgot password');
    expect(authErrorMessage({code:'email_not_confirmed'},'signin')).toContain('Confirm your email');
    expect(authErrorMessage({code:'weak_password'},'signup')).toContain('stronger password');
    expect(authErrorMessage({message:'private server details'},'signup')).not.toContain('private server details');
  });
  afterEach(()=>vi.unstubAllGlobals());
  function setup(send:ReturnType<typeof vi.fn>){
    vi.stubGlobal('window',{location:{origin:'http://localhost:5173'}});
    const unsubscribe=vi.fn();
    const auth={signInWithOtp:send,getSession:vi.fn().mockResolvedValue({data:{session:null},error:null}),onAuthStateChange:vi.fn().mockReturnValue({data:{subscription:{unsubscribe}}})};
    const injector=createEnvironmentInjector([{provide:SupabaseClientService,useValue:{client:{auth}}}],Injector.NULL);
    return {service:runInInjectionContext(injector,()=>new AuthService()),injector};
  }
  it('prevents duplicate requests while a link is being sent',async()=>{
    let finish!:(value:{error:null})=>void;
    const send=vi.fn().mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
    const {service,injector}=setup(send);
    const pending=service.sendMagicLink(' learner@example.com ');
    await service.sendMagicLink('learner@example.com');
    expect(service.sending()).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({email:'learner@example.com',options:{emailRedirectTo:'http://localhost:5173'}});
    finish({error:null});await pending;
    expect(service.sending()).toBe(false);
    expect(service.messageKind()).toBe('success');
    injector.destroy();
  });
  it('recovers from a failed request and allows retry',async()=>{
    const send=vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({error:null});
    const {service,injector}=setup(send);
    await service.sendMagicLink('learner@example.com');
    expect(service.sending()).toBe(false);
    expect(service.messageKind()).toBe('error');
    await service.sendMagicLink('learner@example.com');
    expect(service.messageKind()).toBe('success');
    expect(send).toHaveBeenCalledTimes(2);
    injector.destroy();
  });
  it('requests the sign-in panel without sending an email',()=>{
    const send=vi.fn();
    const {service,injector}=setup(send);
    service.requestSignIn();
    service.requestSignIn();
    expect(service.signInRequests()).toBe(2);
    expect(send).not.toHaveBeenCalled();
    injector.destroy();
  });
  it('does not replace a newer auth event with a stale restored session',async()=>{
    let finish!:(value:{data:{session:null};error:null})=>void;
    let notify!:(event:string,session:unknown)=>void;
    const auth={getSession:vi.fn().mockImplementation(()=>new Promise(resolve=>{finish=resolve;})),onAuthStateChange:vi.fn().mockImplementation((callback:(event:string,session:unknown)=>void)=>{notify=callback;return {data:{subscription:{unsubscribe:vi.fn()}}};})};
    const injector=createEnvironmentInjector([{provide:SupabaseClientService,useValue:{client:{auth}}}],Injector.NULL);
    const service=runInInjectionContext(injector,()=>new AuthService());
    const session={user:{id:'learner'}};
    notify('SIGNED_IN',session);
    finish({data:{session:null},error:null});
    await Promise.resolve();
    expect(service.session()).toBe(session);
    expect(service.initialized()).toBe(true);
    injector.destroy();
  });
  it('signs in with email and password and reports invalid credentials',async()=>{
    const signInWithPassword=vi.fn().mockResolvedValueOnce({error:new Error('invalid')}).mockResolvedValueOnce({error:null});
    const auth={signInWithPassword,getSession:vi.fn().mockResolvedValue({data:{session:null},error:null}),onAuthStateChange:vi.fn().mockReturnValue({data:{subscription:{unsubscribe:vi.fn()}}})};
    const injector=createEnvironmentInjector([{provide:SupabaseClientService,useValue:{client:{auth}}}],Injector.NULL);
    const service=runInInjectionContext(injector,()=>new AuthService());
    await service.passwordAuth(' learner@example.com ','password','signin');
    expect(service.messageKind()).toBe('error');
    expect(signInWithPassword).toHaveBeenCalledWith({email:'learner@example.com',password:'password'});
    await service.passwordAuth('learner@example.com','password','signin');
    expect(service.message()).toBeNull();
    injector.destroy();
  });
  it('requires a recovery event before changing a password',async()=>{
    let notify!:(event:string,session:unknown)=>void;
    const updateUser=vi.fn().mockResolvedValue({error:null});
    const auth={updateUser,getSession:vi.fn().mockResolvedValue({data:{session:null},error:null}),onAuthStateChange:vi.fn().mockImplementation((callback:(event:string,session:unknown)=>void)=>{notify=callback;return {data:{subscription:{unsubscribe:vi.fn()}}};})};
    const injector=createEnvironmentInjector([{provide:SupabaseClientService,useValue:{client:{auth}}}],Injector.NULL);
    const service=runInInjectionContext(injector,()=>new AuthService());
    await service.updatePassword('new-password');expect(updateUser).not.toHaveBeenCalled();
    notify('PASSWORD_RECOVERY',{user:{id:'learner'}});
    await service.updatePassword('short');expect(updateUser).not.toHaveBeenCalled();
    await service.updatePassword('new-password');expect(updateUser).toHaveBeenCalledWith({password:'new-password'});
    expect(service.recovering()).toBe(false);expect(service.messageKind()).toBe('success');
    injector.destroy();
  });
});
