import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardComponent } from '@linguaflow/features/dashboard';
import { SupabaseDashboardRepository } from '@linguaflow/infrastructure/supabase';
import type { DashboardSnapshot } from '@linguaflow/shared/types';
import { AuthService } from '../core/auth.service';
import { SupabaseClientService } from '../core/supabase-client.service';

@Component({
  standalone: true,
  imports: [DashboardComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dashboard">
      <header class="heading"><h1>What would you like to learn?</h1><p>Pick up where you left off, or find a new word to keep.</p></header>
      <section class="study-panel" aria-labelledby="study-title">
        <div class="study-copy">
          <p class="section-label">Your review</p>
          @if (dueLoading()) { <h2 id="study-title">Checking your cards…</h2><p aria-live="polite">Your review queue is loading.</p> }
          @else if (dueError()) { <h2 id="study-title">Your review queue is unavailable</h2><p>We couldn’t load your cards. Please try again.</p><button class="primary" type="button" (click)="reloadDue()">Try again</button> }
          @else if (dueCount() !== null && dueCount()! > 0) { <h2 id="study-title">{{ dueCount() }} {{ dueCount() === 1 ? 'card is' : 'cards are' }} ready to review.</h2><p>Spend a few minutes revisiting words you’ve saved.</p><a class="primary" routerLink="/flashcards">Review cards</a> }
          @else if (dueCount() === 0) { <h2 id="study-title">You’re all caught up.</h2><p>No cards are due right now. You can still practise your saved words.</p><a class="primary" routerLink="/flashcards" [queryParams]="{practice:'1'}">Practise saved cards</a> }
          @else { <h2 id="study-title">Your cards are waiting here.</h2><p>Sign in to see your review queue.</p><a class="primary" routerLink="/flashcards">Open flashcards</a> }
        </div>
        <div class="study-mark" aria-hidden="true"><span>Aa</span><span>your words,<br>ready when you are</span></div>
      </section>
      <section class="activities" aria-labelledby="activities-title"><div class="section-heading"><h2 id="activities-title">Choose your next step</h2><p>Learn something new or return to what you’ve saved.</p></div>
        <div class="activity-list"><a routerLink="/vocabulary"><span class="activity-symbol">Aa</span><span><strong>Explore vocabulary</strong><small>Find words, meanings and examples to save.</small></span><span class="arrow" aria-hidden="true">↗</span></a>
        <a routerLink="/decks"><span class="activity-symbol">▤</span><span><strong>Your decks</strong><small>See and organise your saved words.</small></span><span class="arrow" aria-hidden="true">↗</span></a>
        <a routerLink="/grammar"><span class="activity-symbol">✳</span><span><strong>Grammar</strong><small>Explore lessons and practise the basics.</small></span><span class="arrow" aria-hidden="true">↗</span></a></div>
      </section>
      <section class="progress" aria-labelledby="progress-title"><div class="section-heading"><h2 id="progress-title">Your progress</h2><p>A look at your learning so far.</p></div>
        @if (!api.isConfigured) { <p class="state">Connect your learning space to see your progress.</p> }
        @else if (!auth.initialized()) { <p class="state">Checking your session…</p> }
        @else if (!auth.session()) { <p class="state">Sign in to see your progress.</p> }
        @else if (loading()) { <p class="state" aria-live="polite">Loading your progress…</p> }
        @else if (error()) { <div class="state" role="alert"><p>{{ error() }}</p><button type="button" (click)="reload()">Try again</button></div> }
        @else if (snapshot(); as data) { <lf-dashboard [snapshot]="data" /> }
      </section>
    </div>
  `,
  styles: [`
    .dashboard{max-width:1120px;margin:auto}.heading{margin-bottom:2rem}.heading h1{font-family:Georgia,serif;font-weight:400;letter-spacing:-.035em;font-size:clamp(2rem,4vw,3rem);line-height:1.1;margin:0}.heading p,.section-heading p{color:var(--muted);line-height:1.55;margin:.7rem 0 0}.study-panel{display:grid;grid-template-columns:1fr 220px;overflow:hidden;border-radius:18px;background:#dceee4;color:#183c2e;min-height:235px}.study-copy{padding:2rem 2.3rem;align-self:center}.section-label{font-weight:700;font-size:.8rem;margin:0 0 .8rem}.study-copy h2{font-family:Georgia,serif;font-weight:400;letter-spacing:-.03em;font-size:clamp(1.65rem,3vw,2.25rem);margin:0;line-height:1.15}.study-copy>p:not(.section-label){font-size:.9rem;line-height:1.6;color:#426455;margin:.7rem 0 1.2rem}.primary{display:inline-flex;background:#126c4c;color:#fff;border:0;border-radius:8px;padding:.8rem 1.1rem;font:inherit;font-size:.85rem;font-weight:700;text-decoration:none;cursor:pointer}.primary:focus-visible,.activity-list a:focus-visible{outline:3px solid #b16d28;outline-offset:3px}.study-mark{align-self:stretch;display:flex;flex-direction:column;justify-content:center;align-items:center;border-left:1px solid #b8d8c5;color:#35614c}.study-mark span:first-child{font-family:Georgia,serif;font-size:5rem;line-height:1}.study-mark span:last-child{font-size:.72rem;line-height:1.4;margin-top:.8rem}.activities,.progress{margin-top:2.5rem}.section-heading h2{font-size:1.25rem;margin:0;letter-spacing:-.025em}.section-heading p{font-size:.85rem;margin-top:.35rem}.activity-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;margin-top:1rem}.activity-list a{display:flex;align-items:flex-start;gap:.8rem;padding:1.15rem;border:1px solid var(--border);border-radius:12px;background:var(--surface);text-decoration:none;color:inherit}.activity-list strong,.activity-list small{display:block}.activity-list strong{font-size:.88rem}.activity-list small{color:var(--muted);line-height:1.45;margin-top:.4rem}.activity-symbol{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:9px;background:#e1f3e9;color:#176b4b;font-family:Georgia,serif;font-size:1.15rem}.arrow{margin-left:auto;color:var(--muted)}.progress .section-heading{margin-bottom:1rem}.state{border:1px solid var(--border);border-radius:12px;background:var(--surface);padding:1.2rem;color:var(--muted);font-size:.9rem}.state p{margin:0 0 .5rem}@media(max-width:800px){.activity-list{grid-template-columns:1fr}.activity-list a{align-items:center}}@media(max-width:560px){.heading{margin-bottom:1.4rem}.study-panel{grid-template-columns:1fr}.study-copy{padding:1.5rem}.study-mark{display:none}.activities,.progress{margin-top:2rem}}
  `]
})
export class DashboardPageComponent {
  readonly api = inject(SupabaseClientService);
  readonly auth = inject(AuthService);
  readonly snapshot = signal<DashboardSnapshot | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly dueCount = signal<number | null>(null);
  readonly dueLoading = signal(false);
  readonly dueError = signal(false);
  private request = 0;
  private dueRequest = 0;

  constructor() {
    effect(onCleanup => {
      const user = this.auth.session()?.user;
      const client = this.api.client;
      this.snapshot.set(null); this.error.set(null); this.dueCount.set(null); this.dueError.set(false);
      if (user && client) untracked(() => { void this.load(user.id); void this.loadDue(user.id); });
      else { this.loading.set(false); this.dueLoading.set(false); }
      onCleanup(() => { this.request++; this.dueRequest++; });
    });
  }
  reload(): void { const user = this.auth.session()?.user; if (user) void this.load(user.id); }
  reloadDue(): void { const user = this.auth.session()?.user; if (user) void this.loadDue(user.id); }
  private async load(userId: string): Promise<void> {
    const client = this.api.client; if (!client) return;
    const version = ++this.request; this.loading.set(true); this.error.set(null);
    try { const data = await new SupabaseDashboardRepository(client).getSnapshot(userId); if (!data) throw new Error('Missing dashboard data'); if (version === this.request) this.snapshot.set(data); }
    catch { if (version === this.request) this.error.set('Your progress could not be loaded.'); }
    finally { if (version === this.request) this.loading.set(false); }
  }
  private async loadDue(userId: string): Promise<void> {
    const client = this.api.client; if (!client) return;
    const version = ++this.dueRequest; this.dueLoading.set(true); this.dueError.set(false); this.dueCount.set(null);
    try { const {data, error} = await client.rpc('get_due_flashcards'); if (error || !Array.isArray(data)) throw error ?? new Error('Missing cards'); if (version === this.dueRequest && this.auth.session()?.user.id === userId) this.dueCount.set(data.length); }
    catch { if (version === this.dueRequest) this.dueError.set(true); }
    finally { if (version === this.dueRequest) this.dueLoading.set(false); }
  }
}
