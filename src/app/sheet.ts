import { Directive, ElementRef, Component, DestroyRef, afterNextRender, effect, inject, input, output, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Sheet, store } from './notes';

export type PageLink = { href: string; label: string; hint: string };
export type Rating = { lvl: number; date: string };

// Code blocks and tables that scroll sideways must be reachable by keyboard (WCAG 2.1.1). Only the ones that
// actually overflow become a tab stop, so a sheet with 80 short snippets does not add 80 stops.
// A "group", not a "region": a sheet can have dozens of these and they should not flood the screen reader's landmark list.
@Directive({ selector: '[scrollRegion]', host: { '[attr.tabindex]': 'overflowing() ? 0 : null', '[attr.role]': 'overflowing() ? "group" : null', '[attr.aria-label]': 'overflowing() ? scrollRegion() : null' } })
export class ScrollRegion {
  readonly scrollRegion = input('Code');
  protected readonly overflowing = signal(false);
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const check = () => this.overflowing.set(el.scrollWidth > el.clientWidth + 1);
      const ro = new ResizeObserver(check);
      ro.observe(el);
      if (el.firstElementChild) ro.observe(el.firstElementChild);
      check();
      destroyRef.onDestroy(() => ro.disconnect());
    });
  }
}

@Component({
  selector: 'app-sheet',
  imports: [ScrollRegion, NgTemplateOutlet],
  host: { class: 'sheet-view', '(window:scroll)': 'spy()', '(window:resize)': 'spy()' },
  template: `
    <ng-template #rateTpl>
      <div class="rate" role="group" aria-label="How well do you know this sheet?">
        <span class="rate-label">How well do you know it?</span>
        <!-- segmented control: the highlighter slides to the chosen level -->
        <div class="seg" [class.has]="!!rating()" [style.--i]="(rating()?.lvl ?? 1) - 1">
          <span class="seg-thumb" aria-hidden="true"></span>
          @for (r of rates; track r.lvl) {
            <button type="button" class="seg-btn" [attr.aria-pressed]="rating()?.lvl === r.lvl" (click)="rate.emit(r.lvl)">{{ r.name }}</button>
          }
        </div>
        @if (rating(); as r) { <small>Last rated <time [attr.datetime]="r.date">{{ r.date }}</time></small> }
      </div>
    </ng-template>

    <article class="doc">
      <header class="doc-head">
        <p class="kicker">{{ area() }}</p>
        <h1>{{ sheet().title }}</h1>
        @if (sheet().sub) { <p class="lede">{{ sheet().sub }}</p> }
        <p class="meta">
          <span>{{ sheet().cards.length }} cards</span>
          <span>{{ sheet().minutes }} min read</span>
        </p>
        <div class="tools">
          <button type="button" class="btn btn-outline" [attr.aria-pressed]="selfTest()" (click)="setSelfTest(!selfTest())"
                  title="Hide every card's answer. Say it out loud, then reveal it.">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
            Self-test
          </button>
          <button type="button" class="btn btn-outline" (click)="print()" title="Print this sheet or save it as a PDF">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z"/></svg>
            Print
          </button>
          <ng-container [ngTemplateOutlet]="rateTpl" />
        </div>
      </header>

      @if (sheet().parts.length > 1) {
        <!-- narrow screens: the parts as chips (the wide layout has the rail on the right) -->
        <nav class="parts-nav" aria-label="Jump to part">
          <ol>
            @for (p of sheet().parts; track $index; let i = $index) {
              <li><a [href]="base()" (click)="goTo($event, 'p-' + i)">{{ p.title }}</a></li>
            }
          </ol>
        </nav>
      }

      <div class="cards">
        @for (part of sheet().parts; track $index; let pi = $index) {
          @if (part.title) { <h2 class="part" [id]="'p-' + pi">{{ part.title }}</h2> }
          @for (c of part.cards; track c.num) {
            @let hide = hidden(c.num);
            <section class="card" [class.hide-body]="hide" [id]="'c-' + c.num" [attr.aria-labelledby]="'h-' + c.num" tabindex="-1">
              <h3 class="card-head" [id]="'h-' + c.num"><span class="num">{{ c.num }}</span>{{ c.title }}</h3>
              @if (hide) {
                <button type="button" class="reveal" (click)="reveal(c.num)">Say it out loud, then show the answer</button>
              }
              @for (b of c.blocks; track $index) {
                @if (b.k === 'lead') {
                  <p class="lead" [innerHTML]="b.html"></p>
                } @else if (b.k === 'ul') {
                  <ul>
                    @for (li of b.items; track $index) { <li [innerHTML]="li"></li> }
                  </ul>
                } @else if (b.k === 'table') {
                  <div class="table-wrap" [scrollRegion]="'Table in ' + c.title + ', scrollable'">
                    <table>
                      <thead><tr>@for (h of b.head; track $index) { @if (h) { <th scope="col" [innerHTML]="h"></th> } @else { <th scope="col"><span class="sr-only">Topic</span></th> } }</tr></thead>
                      <tbody>
                        @for (r of b.rows; track $index) {
                          <tr>@for (cell of r; track $index) { <td [innerHTML]="cell"></td> }</tr>
                        }
                      </tbody>
                    </table>
                  </div>
                } @else if (b.k === 'code') {
                  @let key = c.num + '-' + $index;
                  <figure class="code" [attr.data-lang]="b.lang">
                    <figcaption>
                      <span class="code-title">{{ b.file || b.lang }}</span>
                      <button type="button" class="copy" (click)="copy(b.text, key)">{{ copied() === key ? 'Copied' : 'Copy' }}</button>
                    </figcaption>
                    <pre [scrollRegion]="(b.file || b.lang || 'Code') + ' code in ' + c.title + ', scrollable'"><code [innerHTML]="b.html"></code></pre>
                  </figure>
                } @else if (b.k === 'asks') {
                  <div class="asks">
                    @for (a of b.items; track $index) {
                      <details class="ask" [open]="!selfTest()">
                        <summary><span class="ask-tag">Asked</span><span class="ask-q" [innerHTML]="a.q"></span></summary>
                        <p class="ask-a" [innerHTML]="a.a"></p>
                      </details>
                    }
                  </div>
                } @else if (b.k === 'tip') {
                  <p class="tip"><span class="tip-label">Remember</span><span [innerHTML]="b.html"></span></p>
                }
              }
            </section>
          }
        }
      </div>

      <footer class="doc-foot">
        <ng-container [ngTemplateOutlet]="rateTpl" />
        <nav class="foot-nav" aria-label="Sheet navigation">
          @if (prev(); as p) {
            <a class="foot-link" [href]="p.href"><span class="hint">{{ p.hint }}</span><span class="title">{{ p.label }}</span></a>
          } @else { <span></span> }
          @if (next(); as n) {
            <a class="foot-link next" [href]="n.href"><span class="hint">{{ n.hint }}</span><span class="title">{{ n.label }}</span></a>
          }
        </nav>
      </footer>
    </article>

    @if (sheet().parts.length > 1) {
      <aside class="toc" aria-label="On this sheet">
        <p class="label">On this sheet</p>
        <ul>
          @for (p of sheet().parts; track $index; let i = $index) {
            <li>
              <a [href]="base()" [class.active]="activePart() === i" [attr.aria-current]="activePart() === i ? 'location' : null"
                 (click)="goTo($event, 'p-' + i)">{{ p.title }}</a>
            </li>
          }
        </ul>
      </aside>
    }
  `,
})
export class SheetView {
  readonly sheet = input.required<Sheet>();
  readonly area = input('');
  readonly base = input.required<string>();          // "#/cheat-java"
  readonly card = input<number>();                   // deep link: scroll to this card
  readonly quizCard = input<number>();               // "random card": this card starts hidden
  readonly prev = input<PageLink>();
  readonly next = input<PageLink>();
  readonly rating = input<Rating | null>(null);
  readonly rate = output<number>();
  protected readonly rates = [{ lvl: 1, name: 'Shaky' }, { lvl: 2, name: 'OK' }, { lvl: 3, name: 'Solid' }];

  protected readonly selfTest = signal(store.get('selftest') === '1');
  protected readonly revealed = signal<Set<number>>(new Set());
  protected readonly activePart = signal(0);
  protected readonly copied = signal('');
  private raf = 0;

  protected hidden(num: number) { return (this.selfTest() || this.quizCard() === num) && !this.revealed().has(num); }
  protected setSelfTest(v: boolean) { this.selfTest.set(v); this.revealed.set(new Set()); store.set('selftest', v ? '1' : '0'); }
  // The reveal button is removed once pressed; hand focus to the card so keyboard users are not dropped on <body>.
  protected reveal(num: number) {
    this.revealed.update(s => new Set(s).add(num));
    requestAnimationFrame(() => document.getElementById('c-' + num)?.focus({ preventScroll: true }));
  }
  protected print() { window.print(); }

  constructor() {
    // New sheet or deep link to a card: reset what was revealed, then scroll once the DOM is updated.
    effect(() => {
      this.sheet();
      const card = this.card();
      untracked(() => this.revealed.set(new Set()));
      requestAnimationFrame(() => {
        const el = card === undefined ? null : document.getElementById('c-' + card);
        if (el) el.scrollIntoView({ block: 'start' });
        else window.scrollTo({ top: 0 });
        this.spy();
      });
    });
  }

  protected spy() {
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(() => {
      const parts = document.querySelectorAll<HTMLElement>('.part');
      let active = 0;
      parts.forEach((s, i) => { if (s.getBoundingClientRect().top <= 140) active = i; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) active = parts.length - 1;
      this.activePart.set(Math.max(0, active));
    });
  }

  // In-page jump: keep the hash router's address (#/cheat-java), do not let "#p-3" replace it.
  protected goTo(e: MouseEvent, id: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
  }

  protected async copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(key);
      setTimeout(() => { if (this.copied() === key) this.copied.set(''); }, 1600);
    } catch { /* clipboard blocked: the code is still selectable */ }
  }
}
