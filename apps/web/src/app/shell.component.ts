import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
@Component({selector:'lf-shell',standalone:true,imports:[RouterLink,RouterLinkActive,RouterOutlet],changeDetection:ChangeDetectionStrategy.OnPush,template:`
<div class="shell">
  <aside class="sidebar">
    <a class="brand" routerLink="/dashboard" aria-label="LinguaFlow home"><span class="brand-mark" aria-hidden="true">L<span>f</span></span><span class="brand-name">linguaflow<small>your learning space</small></span></a>
    <p class="nav-label">Your workspace</p>
    <nav class="main-nav" aria-label="Main navigation">
      <a routerLink="/dashboard" routerLinkActive="active" ariaCurrentWhenActive="page"><span class="nav-icon" aria-hidden="true">▦</span> Overview</a>
      <a routerLink="/vocabulary" routerLinkActive="active" ariaCurrentWhenActive="page"><span class="nav-icon" aria-hidden="true">▤</span> Vocabulary</a>
      <a routerLink="/decks" routerLinkActive="active" ariaCurrentWhenActive="page"><span class="nav-icon" aria-hidden="true">▱</span> My decks</a>
      <a routerLink="/flashcards" routerLinkActive="active" ariaCurrentWhenActive="page"><span class="nav-icon" aria-hidden="true">◇</span> Flashcards</a>
      <a routerLink="/grammar" routerLinkActive="active" ariaCurrentWhenActive="page"><span class="nav-icon" aria-hidden="true">⌘</span> Grammar</a>
      <a routerLink="/quiz" routerLinkActive="active" ariaCurrentWhenActive="page"><span class="nav-icon" aria-hidden="true">✓</span> Practice</a>
    </nav>
    <div class="sidebar-note"><span aria-hidden="true">✳</span><p>A little progress,<br><strong>every day.</strong></p></div>
  </aside>
  <div class="workspace">
    <header class="topbar"><div class="topbar-title"><span class="topbar-dot" aria-hidden="true"></span><span>English learning</span><span class="topbar-divider" aria-hidden="true">/</span><span class="topbar-muted">Your space</span></div>
      <div class="actions"><button class="theme-button" type="button" (click)="toggleTheme()" [attr.aria-label]="dark() ? 'Switch to light mode' : 'Switch to dark mode'">{{ dark() ? '☀' : '☾' }} <span>{{ dark() ? 'Light' : 'Dark' }}</span></button>
      <span class="account-email">{{ auth.session()?.user?.email }}</span><button class="account-button" (click)="auth.signOut()" [disabled]="auth.signingOut()">{{ auth.signingOut() ? 'Signing out…' : 'Sign out' }}</button></div>
    </header>
    <main class="main-content"><router-outlet /></main>
    <footer class="site-footer"><span>Made for curious minds.</span><span>Learn at your own pace ✳</span></footer>
  </div>
</div>`})
export class ShellComponent {
 readonly auth=inject(AuthService); private readonly router=inject(Router); readonly dark=signal(localStorage.getItem('linguaflow-theme')==='dark');
 constructor(){document.documentElement.dataset['theme']=this.dark()?'dark':'light';effect(()=>{if(this.auth.initialized()&&(!this.auth.session()||this.auth.recovering()))void this.router.navigateByUrl('/login');});}
 toggleTheme():void{this.dark.update(value=>!value);const theme=this.dark()?'dark':'light';document.documentElement.dataset['theme']=theme;localStorage.setItem('linguaflow-theme',theme);}
}
