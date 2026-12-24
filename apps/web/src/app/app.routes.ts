import type { Routes } from '@angular/router';
import { DashboardPageComponent } from './dashboard/dashboard-page.component';
import { VocabularyPageComponent } from './vocabulary/vocabulary-page.component';
import { FlashcardsPageComponent } from './flashcards/flashcards-page.component';
import { DecksPageComponent } from './decks/decks-page.component';
import { DeckDetailPageComponent } from './decks/deck-detail-page.component';
import { GrammarPageComponent } from './grammar/grammar-page.component';
import { QuizPageComponent } from './quiz/quiz-page.component';
import { LoginPageComponent } from './core/login-page.component';
import { requireSession } from './core/auth.guard';
import { ShellComponent } from './shell.component';
export const routes: Routes = [
  { path: 'login', component: LoginPageComponent, title: 'Sign in · LinguaFlow' },
  { path: '', component: ShellComponent, canActivate: [requireSession], canActivateChild: [requireSession], children: [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: DashboardPageComponent, title: 'Dashboard · LinguaFlow' },
  { path: 'vocabulary', component: VocabularyPageComponent, title: 'Vocabulary · LinguaFlow' },
  { path: 'flashcards', component: FlashcardsPageComponent, title: 'Flashcards · LinguaFlow' },
  { path: 'decks', component: DecksPageComponent, title: 'Decks · LinguaFlow' },
  { path: 'decks/:id', component: DeckDetailPageComponent, title: 'Deck · LinguaFlow' },
  { path: 'grammar', component: GrammarPageComponent, title: 'Grammar · LinguaFlow' },
  { path: 'quiz', component: QuizPageComponent, title: 'Quiz · LinguaFlow' },
  { path: '**', redirectTo: 'dashboard' }
  ] }
];
