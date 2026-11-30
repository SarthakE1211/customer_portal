import { Component, OnDestroy, OnInit } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { DataService } from '../../core/data.service';
import { nf } from '../../core/format';
import { OPEN_STAGES } from '../../core/models';
import { ToastService } from '../../core/toast.service';

const FAQS: [string, string][] = [
  ['How do I reschedule a booked visit?', 'Open the work order, choose Reschedule and pick a new slot. Slots inside 24 hours need service-desk approval, so you will see a confirmation once it is accepted.'],
  ['What is a happy code and when do I share it?', 'A four-digit code that closes a work order. Share it with the engineer only after the work is finished and you are satisfied with it.'],
  ['How is SLA calculated on my work orders?', 'SLA starts when your request is accepted and pauses while it is waiting on your approval. The SLA Dashboard shows met and breached tickets by month and by priority.'],
  ['Can I add a second contact person to a site?', 'Yes. Edit the site under Saved addresses and add an alternate contact. Both contacts receive visit SMS alerts.'],
  ['How do I export a report as PDF or PowerPoint?', 'On the dashboard, choose Export, tick the reports you want, pick Summary or Full detail and a format, then select Download.'],
  ['Where can I see tickets that are still open?', 'Use the Raised and Ongoing tabs in the Tickets section of the dashboard, or filter Work orders by stage.']
];

/** Support page from the dashboard design: contact cards, searchable FAQ, support details. */
@Component({
  selector: 'cp-support',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, RouterLink],
  template: `
  <main class="wrap">
    <div class="pghead"><h1>Support</h1><p>Get help with dispatch visits, SLAs and billing for {{ customerName || 'your account' }}.</p></div>
    <div class="supgrid">
      <div class="col">
        <div class="contacts">
          <div class="ccard hot">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8 8 0 0 1-11.7 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>
            <b>Email to service desk</b><span>Typically replies in 4 min</span>
            <span class="addr">{{ email }}</span><button type="button" class="copy" (click)="copy(email)">Copy address</button>
          </div>
          <div class="ccard">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>
            <b>Call support</b><span>24×7, including weekends</span>
            <span class="addr">{{ phone }}</span><button type="button" class="copy" (click)="copy(phone)">Copy number</button>
          </div>
        </div>
        <label class="helpsearch">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" [(ngModel)]="q" placeholder='Search help — e.g. "reschedule a visit"' aria-label="Search help"></label>
        <div class="lbl">Popular questions</div>
        <div class="panel faq" *ngIf="faqs.length">
          <details *ngFor="let f of faqs" [open]="!!q.trim()"><summary>{{ f[0] }}</summary><p>{{ f[1] }}</p></details>
        </div>
        <p class="none" *ngIf="!faqs.length">No answers match that search. Email or call the service desk and we'll help.</p>
      </div>
      <div class="col">
        <button type="button" class="panel kb" (click)="toast.show('The knowledge base opens in the Vantage help centre')">
          <span class="ic"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M8 7h7M8 11h7"/></svg></span>
          <span class="grow"><b>Knowledge base</b><small>Articles on dispatch, SLAs and billing</small></span><span class="chev">›</span>
        </button>
        <section class="panel hours"><b class="ht">Your support details</b>
          <div><span>Account</span><b>{{ customerName || '—' }}</b></div>
          <div><span>Service desk hours</span><b>24×7</b></div>
          <div><span>P1 response target</span><b>Within 4 h</b></div>
          <div><span>P2 response target</span><b>Within 8 h</b></div>
          <div><span>Open work orders</span><b>{{ open === null ? '…' : nf(open) }}</b></div>
        </section>
        <a class="btn primary" routerLink="/raise-ticket">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>Raise a ticket</a>
      </div>
    </div>
  </main>`,
  styles: [`
  :host{--brand:#c4122f;--brand-soft:#fde9ec;--fg:#1d1617;--muted:#6f6566;--faint:#a39a9b;--line:#e6e1e1;--line-soft:#efebeb;--surface:#fff;--surface-2:#f7f5f5;display:block}
  .wrap{max-width:1280px;margin:0 auto;padding:20px 24px 48px;display:flex;flex-direction:column;gap:18px;color:var(--fg)}
  .pghead h1{margin:0;font-size:22px;font-weight:600}.pghead p{margin:3px 0 0;font-size:13px;color:var(--muted)}
  .panel{background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:0 1px 2px rgba(60,20,25,.06),0 4px 14px rgba(60,20,25,.05)}
  .supgrid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px;align-items:start}
  .col{display:flex;flex-direction:column;gap:14px}
  .contacts{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .ccard{border-radius:14px;padding:18px;border:1px solid var(--line);background:var(--surface);display:flex;flex-direction:column;gap:6px;min-width:0}
  .ccard.hot{background:var(--brand);border-color:var(--brand);color:#fff}
  .ccard svg{width:20px;height:20px}.ccard b{font-size:15px;font-weight:600}.ccard span{font-size:12.5px;opacity:.85}
  .ccard .addr{font-family:"Roboto Mono",ui-monospace,monospace;user-select:all;word-break:break-all}
  .copy{align-self:flex-start;margin-top:4px;height:30px;border-radius:8px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;font-size:12px;font-weight:600;padding:0 10px;cursor:pointer}
  .helpsearch{display:flex;align-items:center;gap:10px;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 14px;background:var(--surface);color:var(--muted)}
  .helpsearch input{border:0;outline:0;flex:1;min-width:0;font:inherit;font-size:14px;background:transparent;color:var(--fg)}
  .lbl{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-top:4px}
  .faq{overflow:hidden}.faq details{border-bottom:1px solid var(--line-soft)}.faq details:last-child{border-bottom:0}
  .faq summary{list-style:none;padding:15px 18px;font-weight:600;font-size:14px;cursor:pointer;display:flex;justify-content:space-between;gap:10px}
  .faq summary::-webkit-details-marker{display:none}
  .faq summary::after{content:"";width:8px;height:8px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);margin-top:4px;flex-shrink:0}
  .faq details[open] summary::after{transform:rotate(-135deg);margin-top:8px}
  .faq details p{margin:0;padding:0 18px 16px;color:var(--muted);font-size:13.5px;line-height:1.6}
  .none{margin:0;color:var(--muted);font-size:13px}
  .kb{display:flex;gap:14px;align-items:center;padding:16px;cursor:pointer;font:inherit;text-align:left;color:inherit;width:100%}
  .kb .ic{width:40px;height:40px;border-radius:11px;background:var(--brand-soft);display:grid;place-items:center;color:var(--brand);flex-shrink:0}
  .kb .grow{flex:1}.kb b{display:block;font-size:14px;font-weight:600}.kb small{font-size:12.5px;color:var(--muted)}.kb .chev{color:var(--faint);font-size:20px}
  .hours{padding:16px 18px;font-size:13px;display:flex;flex-direction:column;gap:8px}
  .hours .ht{font-size:14px;font-weight:600}.hours div{display:flex;justify-content:space-between;gap:10px}.hours span{color:var(--muted)}
  .btn{height:44px;border-radius:10px;font-weight:600;font-size:13px;display:inline-flex;align-items:center;justify-content:center;gap:7px;text-decoration:none}
  .btn.primary{background:var(--brand);color:#fff}.btn svg{width:15px;height:15px}
  @media (max-width:1100px){.supgrid{grid-template-columns:1fr}}
  @media (max-width:640px){.wrap{padding-inline:16px}.contacts{grid-template-columns:1fr}}
  `]
})
export class SupportComponent implements OnInit, OnDestroy {
  readonly nf = nf;
  readonly email = 'servicedesk@vantage.example';
  readonly phone = '+1 (800) 555-0199';
  q = '';
  customerName = '';
  open: number | null = null;
  private sub?: Subscription;

  constructor(private data: DataService, public toast: ToastService) {}

  ngOnInit(): void {
    this.sub = this.data.watch().subscribe({
      next: d => { this.customerName = d.customerName; this.open = d.tickets.filter(t => OPEN_STAGES.includes(t.stage)).length; },
      error: () => (this.open = null)
    });
  }
  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  get faqs(): [string, string][] {
    const q = this.q.trim().toLowerCase();
    return FAQS.filter(f => !q || (f[0] + ' ' + f[1]).toLowerCase().includes(q));
  }
  copy(v: string): void {
    Promise.resolve(navigator.clipboard?.writeText(v)).then(() => this.toast.show('Copied ' + v)).catch(() => this.toast.show(v));
  }
}
