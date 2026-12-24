import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router, type CanActivateFn } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { AuthService } from './auth.service';

export const requireSession:CanActivateFn=(_route,state)=>{
  const auth=inject(AuthService);const router=inject(Router);
  return toObservable(auth.initialized).pipe(filter(Boolean),take(1),map(()=>auth.session()&&!auth.recovering()?true:router.createUrlTree(['/login'],{queryParams:{returnUrl:state.url}})));
};
