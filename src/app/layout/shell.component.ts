import { Component, ElementRef, HostListener, OnDestroy, OnInit } from '@angular/core';
import { AsyncPipe, NgClass, NgFor, NgIf, NgTemplateOutlet, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Observable, catchError, combineLatest, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiService } from '../core/api.service';
import { CustomerOption, DataService } from '../core/data.service';
import { SessionService } from '../core/session.service';
import { GROUPS } from '../pages/menu/menu.component';
import { ProfileDrawerComponent } from './profile-drawer.component';

export interface Note { id: number; title: string; text: string; when: string; type: string; }
/** One company in the header: its logo, or its initials when it has none. */
interface Brand { name: string; logo: string; initials: string; }
interface CustomerChoice { id: number; si: string; brand: Brand; }

@Component({
  selector: 'cp-shell',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, NgTemplateOutlet, SlicePipe, AsyncPipe, FormsModule, RouterOutlet, RouterLink, RouterLinkActive, ProfileDrawerComponent],
  templateUrl: './shell.component.html',
  styleUrls: ['./shell.component.css']
})
export class ShellComponent implements OnInit, OnDestroy {
  /** Bell: the user's in-app notifications, polled every minute. */
  bellOpen = false;
  notes: Note[] = [];
  /** Same filter buttons as the admin panel's drawer (NOTIFICATION_TYPE codes). */
  readonly noteTabs = [
    { key: 'All', label: 'All', types: [] as string[] },
    { key: 'O', label: 'Work Order', types: ['O', 'J'] },
    { key: 'PJ', label: 'Pending Work Order', types: ['PJ'] },
    { key: 'TA', label: 'Approval Requests', types: ['TA', 'CA'] },
    { key: 'IR', label: 'Inventory Requests', types: ['IR'] },
    { key: 'F', label: 'Feedbacks', types: ['F'] }
  ];
  noteTab = 'All';
  noteQ = '';
  get shownNotes(): Note[] {
    const types = this.noteTabs.find(t => t.key === this.noteTab)?.types || [];
    const q = this.noteQ.trim().toLowerCase();
    return this.notes.filter(n => (!types.length || types.includes(n.type)) && (!q || (n.title + ' ' + n.text).toLowerCase().includes(q)));
  }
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
  /** Highlight Reports while any report page is open (the tab itself only opens the menu). */
  get onReports(): boolean { return this.router.url.startsWith('/reports'); }
  search = '';
  readonly version = environment.version;
  /** Shown under the user's name, as in the admin header. */
  customerName$: Observable<string> = this.data.watch().pipe(map(d => d.customerName), catchError(() => of('')));

  /** SI and end client shown in the header; either is null when the viewer's customers do not share one. */
  brands$: Observable<{ si: Brand | null; client: Brand | null }> = combineLatest([this.data.selectedCustomer$, this.data.customers()]).pipe(
    map(([selected, customers]) => this.brandsOf(selected ? customers.filter(c => c.ID === selected) : customers)),
    catchError(() => of({ si: null, client: null }))
  );

  /** Customer picker, for a user mapped to more than one customer. */
  pickOpen = false;
  pickQ = '';
  choices: CustomerChoice[] = [];
  get shownChoices(): CustomerChoice[] {
    const q = this.pickQ.trim().toLowerCase();
    return q ? this.choices.filter(c => (c.brand.name + ' ' + c.si).toLowerCase().includes(q)) : this.choices;
  }
  private choicesSub = this.data.customers().subscribe({
    next: list => (this.choices = list.map(c => ({ id: c.ID, si: c.SI_NAME || '', brand: this.brand(c.NAME || '', c.LOGO) }))),
    error: () => {}
  });

  constructor(public session: SessionService, public data: DataService, private router: Router, private api: ApiService, private host: ElementRef<HTMLElement>) {}

  togglePick(): void { this.pickOpen = !this.pickOpen; this.pickQ = ''; }
  pick(id: number | null): void {
    this.pickOpen = false;
    if (id !== this.data.selectedCustomer$.value) this.data.selectCustomer(id);
  }
  @HostListener('document:click', ['$event']) onDocClick(ev: Event): void {
    if (this.pickOpen && !this.host.nativeElement.querySelector('.custbrand')?.contains(ev.target as Node)) this.pickOpen = false;
  }

  ngOnInit(): void {
    try { this.lastSeen = Number(localStorage.getItem(this.seenKey)) || 0; } catch { this.lastSeen = 0; }
    this.loadNotes();
    // Apply the saved "Compact tables" setting on every page.
    this.api.settings().subscribe({ next: (r: any) => { if (r?.code === 200) document.body.classList.toggle('cp-compact', !!r.data?.COMPACT_DENSITY); }, error: () => {} });
    this.poll = setInterval(() => this.loadNotes(), 60000);
  }
  ngOnDestroy(): void { this.choicesSub.unsubscribe(); if (this.poll) clearInterval(this.poll); }

  private brandsOf(customers: CustomerOption[]): { si: Brand | null; client: Brand | null } {
    // Child accounts sit under their parent, so only the top accounts count.
    const ids = new Set(customers.map(c => c.ID));
    const top = customers.filter(c => !c.PARENT_CUSTOMER_ID || !ids.has(c.PARENT_CUSTOMER_ID));
    const first = top[0];
    if (!first) return { si: null, client: null };
    const oneSi = !!first.SI_ID && top.every(c => c.SI_ID === first.SI_ID);
    return {
      si: oneSi ? this.brand(first.SI_NAME || '', first.SI_LOGO) : null,
      client: top.length === 1 ? this.brand(first.NAME, first.LOGO) : null
    };
  }

  private brand(name: string, logo?: string): Brand {
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || '?';
    return { name, logo: logo ? this.api.staticUrl('CustomerProfile', logo) : '', initials };
  }

  loadNotes(): void {
    this.notesLoading = !this.notes.length;
    this.api.notifications(50).subscribe({
      next: (r: any) => {
        this.notesLoading = false;
        if (r?.code !== 200) { this.notesError = true; return; }
        this.notesError = false;
        this.notes = (r.data || []).map((n: any) => ({
          id: Number(n.ID) || 0,
          title: n.TITLE || 'Notification',
          text: n.DESCRIPTION || '',
          type: String(n.NOTIFICATION_TYPE || ''),
          when: this.fmtWhen(n.CREATED_MODIFIED_DATE || n.CREATED_DATETIME || n.CREATED_DATE)
        }));
      },
      error: () => { this.notesLoading = false; this.notesError = true; }
    });
  }

  private fmtWhen(v: any): string {
    const d = v ? new Date(v) : null;
    return d && !isNaN(d.getTime())
      ? d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      : '';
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
  /** Icon colour, same rules as the admin panel's drawer. */
  noteIconClass(n: Note): string {
    const t = n.title.toLowerCase();
    if (t.includes('order')) return 'ic-order';
    if (t.includes('job')) return t.includes('completed') ? 'ic-completed' : 'ic-job';
    if (t.includes('inventory') || t.includes('payment')) return t.includes('low stock alert') ? 'ic-alert' : 'ic-inventory';
    if (t.includes('happy code')) return 'ic-code';
    if (t.includes('ticket')) return 'ic-ticket';
    if (t.includes('feedback')) return 'ic-feedback';
    if (t.includes('cancel')) return 'ic-alert';
    return 'ic-default';
  }
  isNew(n: Note): boolean { return n.id > this.lastSeen; }

  @HostListener('document:keydown.escape') onEsc(): void { this.bellOpen = false; this.pickOpen = false; }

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
