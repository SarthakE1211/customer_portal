import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiService } from '../core/api.service';
import { DataService } from '../core/data.service';
import { SessionService } from '../core/session.service';
import { GROUPS } from '../pages/menu/menu.component';
import { ProfileDrawerComponent } from './profile-drawer.component';

export interface Note { id: number; title: string; text: string; when: string; }

@Component({
  selector: 'cp-shell',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, FormsModule, RouterOutlet, RouterLink, RouterLinkActive, ProfileDrawerComponent],
  templateUrl: './shell.component.html',
  styleUrls: ['./shell.component.css']
})
export class ShellComponent implements OnInit, OnDestroy {
  /** Bell: the user's in-app notifications, polled every minute. */
  bellOpen = false;
  notes: Note[] = [];
  notesLoading = false;
  notesError = false;
  private lastSeen = 0;
  private poll?: ReturnType<typeof setInterval>;
  get unread(): number { return this.notes.filter(n => n.id > this.lastSeen).length; }
  private get seenKey(): string { return 'cp_notes_seen_' + (this.session.session?.email || ''); }

  drawerOpen = false;
  /** Reports dropdown: the Menu List's "Order Reports" group, opened on hover. */
  repOpen = false;
  readonly reports = GROUPS.find(g => g.title === 'Order Reports')?.items || [];
  onRepBlur(ev: FocusEvent): void {
    if (!(ev.currentTarget as HTMLElement).contains(ev.relatedTarget as Node)) this.repOpen = false;
  }
  search = '';
  readonly version = environment.version;
  /** Shown under the user's name, as in the admin header. */
  customerName$: Observable<string> = this.data.watch().pipe(map(d => d.customerName), catchError(() => of('')));

  constructor(public session: SessionService, public data: DataService, private router: Router, private api: ApiService) {}

  ngOnInit(): void {
    try { this.lastSeen = Number(localStorage.getItem(this.seenKey)) || 0; } catch { this.lastSeen = 0; }
    this.loadNotes();
    this.poll = setInterval(() => this.loadNotes(), 60000);
  }
  ngOnDestroy(): void { if (this.poll) clearInterval(this.poll); }

  loadNotes(): void {
    this.notesLoading = !this.notes.length;
    this.api.notifications(20).subscribe({
      next: (r: any) => {
        this.notesLoading = false;
        if (r?.code !== 200) { this.notesError = true; return; }
        this.notesError = false;
        this.notes = (r.data || []).map((n: any) => ({
          id: Number(n.ID) || 0,
          title: n.TITLE || 'Notification',
          text: n.DESCRIPTION || '',
          when: n.CREATED_MODIFIED_DATE || n.CREATED_DATETIME || n.CREATED_DATE || ''
        }));
      },
      error: () => { this.notesLoading = false; this.notesError = true; }
    });
  }

  toggleBell(): void {
    this.bellOpen = !this.bellOpen;
    if (this.bellOpen) { this.loadNotes(); this.markSeen(); }
  }
  markSeen(): void {
    const top = this.notes.reduce((m, n) => Math.max(m, n.id), this.lastSeen);
    this.lastSeen = top;
    try { localStorage.setItem(this.seenKey, String(top)); } catch { /* private mode */ }
  }
  isNew(n: Note): boolean { return n.id > this.lastSeen; }

  @HostListener('document:click', ['$event'])
  onDocClick(ev: MouseEvent): void {
    if (this.bellOpen && !(ev.target as HTMLElement)?.closest?.('.bellwrap')) this.bellOpen = false;
  }
  @HostListener('document:keydown.escape') onEsc(): void { this.bellOpen = false; }

  get initials(): string {
    const name = this.session.session?.name || this.session.session?.email || '?';
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('');
  }

  openProfile(): void { this.drawerOpen = true; }

  runSearch(): void {
    const q = this.search.trim();
    this.router.navigate(['/work-orders'], { queryParams: q ? { q } : {} });
  }
}
