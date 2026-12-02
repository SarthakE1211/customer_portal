import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataService } from '../../core/data.service';
import { SessionService } from '../../core/session.service';
import { nf } from '../../core/format';

@Component({
  selector: 'cp-reports',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink],
  template: `
    <main class="page">
      <h1 class="h1">Reports</h1>
      <p class="lead">Self-serve reports for {{ customerName || 'your account' }}. Every report respects your filters and exports to CSV.</p>
      <div class="lib">
        <a class="card report" routerLink="/reports/work-orders">
          <div class="row">
            <span class="ico" aria-hidden="true">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#B0102A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.4h8.4L19 8v12.6H6z"/><path d="M14 3.4V8h5"/><path d="M9 17v-3M12 17v-6M15 17v-4"/></svg>
            </span>
            <span class="grow">
              <b>Customer work order report</b>
              <small>Work orders · stage · technician · schedule</small>
            </span>
            <span class="chev">›</span>
          </div>
          <p>Every work order raised for your account, with its current stage, assigned technician, visit slot and priority. Filter by date, stage, state or visit type, then export.</p>
          <div class="row foot">
            <span class="meta" *ngIf="count !== null">{{ nf(count) }} work orders</span>
            <span class="meta">CSV</span>
            <span class="spacer"></span>
            <span class="open">Open report</span>
          </div>
        </a>
      </div>

      <h2 class="h2">Saved reports</h2>
      <p class="lead" *ngIf="!saved.length">You have no saved reports yet. Set filters on the Dashboard and click <b class="inl">Save report</b>.</p>
      <div class="lib" *ngIf="saved.length">
        <div class="card report saved" *ngFor="let s of saved">
          <a class="row" routerLink="/dashboard" [queryParams]="{ saved: s.name }">
            <span class="ico" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B0102A" stroke-width="2"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg>
            </span>
            <span class="grow"><b>{{ s.name }}</b><small>{{ describe(s.f) }}</small></span>
            <span class="open">Open</span>
          </a>
          <button type="button" class="del" (click)="remove(s)" [attr.aria-label]="'Delete ' + s.name">Delete</button>
        </div>
      </div>
    </main>
  `,
  styles: [`
    .lead { margin: 4px 0 18px; font-size: 14px; color: var(--ink-3); }
    .lib { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 16px; }
    .report { display: flex; flex-direction: column; gap: 14px; padding: 20px 22px; color: inherit; text-decoration: none; }
    .report:hover { border-color: var(--brand-tint-border); box-shadow: 0 10px 26px rgba(176,16,42,.08); text-decoration: none; color: inherit; }
    .ico { width: 44px; height: 44px; flex-shrink: 0; border-radius: 12px; background: var(--brand-tint); border: 1px solid var(--brand-tint-border); display: grid; place-items: center; margin-right: 4px; }
    b { display: block; font-size: 16px; font-weight: 800; }
    small { display: block; font-size: 12.5px; font-weight: 600; color: var(--muted); margin-top: 2px; }
    .chev { font-size: 22px; color: var(--faint); }
    p { margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--ink-2); }
    .foot { padding-top: 13px; border-top: 1px solid var(--row-line); }
    .meta { font-size: 12px; font-weight: 800; color: var(--ink-2); background: var(--bg); border: 1px solid var(--border); border-radius: 999px; padding: 4px 10px; }
    .h2 { margin: 28px 0 4px; font-size: 18px; font-weight: 800; }
    .inl { display: inline; font-size: inherit; }
    .saved { flex-direction: row; align-items: center; gap: 10px; padding: 14px 18px; }
    .saved .row { flex: 1; display: flex; align-items: center; gap: 10px; color: inherit; text-decoration: none; min-width: 0; }
    .grow { flex: 1; min-width: 0; }
    .del { border: 0; background: none; color: var(--muted); font: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer; }
    .del:hover { color: var(--brand); }
    .open { font-size: 13px; font-weight: 800; color: var(--brand); }
  `]
})
export class ReportsComponent implements OnInit, OnDestroy {
  private sub?: Subscription;
  readonly nf = nf;
  customerName = '';
  count: number | null = null;
  saved: { name: string; f: any }[] = [];
  private readonly prefKey: string;

  constructor(private data: DataService, session: SessionService) {
    // Same browser storage the Dashboard writes when you click "Save report".
    this.prefKey = 'cp_dash2_' + (session.session?.userId || '');
    try { const p = JSON.parse(localStorage.getItem(this.prefKey) || '{}'); if (Array.isArray(p.saved)) this.saved = p.saved; } catch { /* ignore */ }
  }

  describe(f: any): string {
    const parts = [f?.region, f?.state, f?.city && 'City: ' + f.city, f?.status,
      f?.prio?.length ? f.prio.map((i: number) => 'P' + (i + 1)).join(', ') : ''].filter(Boolean);
    return parts.length ? parts.join(' · ') : 'All tickets';
  }

  remove(s: { name: string }): void {
    this.saved = this.saved.filter(x => x !== s);
    try { const p = JSON.parse(localStorage.getItem(this.prefKey) || '{}'); p.saved = this.saved; localStorage.setItem(this.prefKey, JSON.stringify(p)); } catch { /* ignore */ }
  }

  ngOnInit(): void {
    this.sub = this.data.watch().subscribe({
      next: d => { this.customerName = d.customerName; this.count = d.tickets.length; },
      error: () => (this.count = null)
    });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }
}
