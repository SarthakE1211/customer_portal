import { Component } from '@angular/core';
import { Location, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastService } from '../../core/toast.service';

export interface Item { label: string; path: string; query?: Record<string, string>; }
export interface Group { title: string; icon: 'list' | 'doc'; items: Item[]; }

const OPEN = 'created,accepted,scheduled,ongoing';
export const GROUPS: Group[] = [
  { title: 'Ticket Activities', icon: 'list', items: [
    { label: 'Work Orders', path: '/work-orders' },
    { label: 'Raise a Ticket', path: '/raise-ticket' }
  ] },
  { title: 'Order Reports', icon: 'doc', items: [
    { label: 'SLA Breach Report', path: '/dashboard', query: { sla: 'fail' } },
    { label: 'Customer Wise Order Details', path: '/reports/work-orders', query: { title: 'Customer wise order details', view: 'customer' } },
    { label: 'Technician Pending Work Order Details', path: '/reports/work-orders', query: { stage: OPEN, tech: '__assigned', title: 'Technician pending work orders' } },
    { label: 'Technician Timesheet', path: '/reports/work-orders', query: { stage: 'completed', tech: '__assigned', title: 'Technician timesheet', view: 'timesheet' } },
    { label: 'Assigned Work Orders', path: '/reports/work-orders', query: { tech: '__assigned', title: 'Assigned work orders' } },
    { label: 'Technician Performance Details', path: '/reports/work-orders', query: { stage: 'completed', tech: '__assigned', title: 'Technician performance details', view: 'performance' } },
    { label: 'Work Order Cancellation Details', path: '/reports/work-orders', query: { stage: 'cancelled', title: 'Work order cancellation details' } },
    { label: 'Work Order Summary', path: '/reports/work-orders', query: { title: 'Work order summary', view: 'summary' } }
  ] },
  { title: 'Masters', icon: 'list', items: [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Support', path: '/support' }
  ] }
];

/** "Menu List": every form the customer can open, grouped, with a search. */
@Component({
  selector: 'cp-menu',
  standalone: true,
  imports: [NgFor, NgIf, FormsModule],
  template: `
  <div class="mhead">
    <button type="button" class="x" (click)="close()" aria-label="Close menu">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <h1>Menu List</h1>
  </div>
  <main class="mpage">
    <form class="msearch" role="search" (ngSubmit)="submit()">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input type="search" name="q" [(ngModel)]="input" (ngModelChange)="onType($event)" placeholder="Search forms... (type at least 3 characters and press Enter)" aria-label="Search forms">
      <button type="submit"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>Search</button>
    </form>
    <div class="mgrid">
      <section class="mcard" *ngFor="let g of groups">
        <div class="mh">
          <i aria-hidden="true">
            <svg *ngIf="g.icon === 'list'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 7h12M6 12h12M6 17h12"/></svg>
            <svg *ngIf="g.icon === 'doc'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/></svg>
          </i>
          <b>{{ g.title }}</b>
        </div>
        <ul><li *ngFor="let it of g.items"><button type="button" (click)="open(it)">
          <ng-container *ngFor="let p of parts(it.label)"><mark *ngIf="p.hit">{{ p.t }}</mark><ng-container *ngIf="!p.hit">{{ p.t }}</ng-container></ng-container>
        </button></li></ul>
      </section>
      <p class="mempty" *ngIf="!groups.length">No forms match "{{ q }}"</p>
    </div>
  </main>`,
  styles: [`
  :host{--brand:#c4122f;--brand-soft:#fde9ec;--brand-line:#f8d3d9;--fg:#1d1617;--muted:#6f6566;--faint:#a39a9b;display:block;background:#fff;min-height:100vh;border-top:3px solid #f1eeee;font-family:"Poppins",system-ui,sans-serif}
  .mhead{display:flex;align-items:center;gap:20px;height:56px;padding:0 26px;border-bottom:1px solid #f1eeee}
  .mhead h1{margin:0;font-size:17px;font-weight:500;color:var(--fg)}
  .x{width:32px;height:32px;border:0;background:none;border-radius:8px;display:grid;place-items:center;color:var(--fg);cursor:pointer}
  .x:hover{background:#f7f5f5}
  .mpage{padding:20px 0 24px;display:flex;flex-direction:column;align-items:center;gap:20px}
  .msearch{display:flex;align-items:center;gap:10px;width:min(620px,calc(100% - 32px));border:1px solid var(--brand-line);border-radius:4px;padding:4px 4px 4px 8px;background:#fff;color:var(--faint)}
  .msearch:focus-within{border-color:#eaa9b4}
  .msearch input{flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;font-size:13px;color:var(--fg);height:34px}
  .msearch input::placeholder{color:#a8a3b8}
  .msearch button{display:inline-flex;align-items:center;gap:10px;height:34px;padding:0 18px;border:0;border-radius:3px;background:linear-gradient(135deg,#c7484f,#b0262e);color:#fff;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;box-shadow:0 4px 10px rgba(176,38,46,.3)}
  .mgrid{align-self:stretch;display:flex;flex-wrap:wrap;gap:16px;padding:0 6.4%}
  .mcard{width:330px;max-width:100%;height:min(520px,calc(100vh - 170px));min-height:300px;border:1px solid var(--brand-line);border-radius:16px;overflow:hidden;background:#fff;display:flex;flex-direction:column;box-shadow:0 1px 4px rgba(196,18,47,.05)}
  .mh{display:flex;align-items:center;gap:12px;height:56px;padding:0 16px;background:linear-gradient(90deg,#fde3e6,#fdeef0);border-bottom:1px solid var(--brand-line)}
  .mh i{width:32px;height:32px;flex-shrink:0;border-radius:9px;display:grid;place-items:center;background:linear-gradient(135deg,#c7484f,#b0262e);color:#fff;box-shadow:0 2px 6px rgba(176,38,46,.3)}
  .mh i svg{width:17px;height:17px;display:block}
  .mh b{font-size:14px;font-weight:600;color:#a3242c}
  ul{list-style:none;margin:0;padding:10px 0;overflow-y:auto;flex:1}
  li button{display:block;width:100%;text-align:left;border:0;background:none;font:inherit;font-size:13.5px;color:#3a3536;padding:7px 22px;cursor:pointer}
  li button:hover{color:var(--brand);background:var(--brand-soft)}
  mark{background:#fbe3b8;color:inherit;border-radius:2px}
  .mempty{color:var(--muted);font-size:14px;padding:30px;width:100%;text-align:center;margin:0}
  @media (max-width:640px){.mhead{padding:0 16px}.mgrid{padding:0 16px}.mcard{width:100%;height:auto;min-height:0}.msearch button{padding:0 14px}}
  `]
})
export class MenuComponent {
  input = '';
  q = '';

  constructor(private router: Router, private location: Location, private toast: ToastService) {}

  get groups(): Group[] {
    const q = this.q.trim().toLowerCase();
    if (!q) return GROUPS;
    return GROUPS.map(g => ({ ...g, items: g.title.toLowerCase().includes(q) ? g.items : g.items.filter(i => i.label.toLowerCase().includes(q)) }))
      .filter(g => g.items.length);
  }

  /** Searches live from 3 characters; clearing the box shows everything again. */
  onType(v: string): void { this.q = v.trim().length >= 3 ? v : ''; }
  submit(): void {
    const v = this.input.trim();
    if (v && v.length < 3) { this.toast.show('Type at least 3 characters'); return; }
    this.q = v;
  }

  parts(label: string): { t: string; hit: boolean }[] {
    const q = this.q.trim().toLowerCase(), i = q ? label.toLowerCase().indexOf(q) : -1;
    if (i < 0) return [{ t: label, hit: false }];
    return [{ t: label.slice(0, i), hit: false }, { t: label.slice(i, i + q.length), hit: true }, { t: label.slice(i + q.length), hit: false }].filter(p => p.t);
  }

  open(it: Item): void { this.router.navigate([it.path], { queryParams: it.query || {} }); }
  close(): void { window.history.length > 1 ? this.location.back() : this.router.navigate(['/dashboard']); }
}
