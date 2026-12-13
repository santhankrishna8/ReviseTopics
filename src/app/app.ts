import { Component, ElementRef, afterNextRender, computed, effect, signal, untracked, viewChild } from '@angular/core';
import { Sheet, loadSheet, store } from './notes';
import { CARD_MOVED, GROUPS, MOVED, SHEETS } from './topics';
import { PageLink, Rating, SheetView } from './sheet';
import { ThemeToggle } from './theme-toggle';

type Route = { id: string; card?: number };
type Hit = { kind: 'Sheet' | 'Card' | 'Asked'; title: string; where: string; href: string; hay: string };

const HOME: Route = { id: 'missed' };   // the most asked questions first
const known = (id: string) => SHEETS.some(t => t.id === id);
const nameOf = (id: string) => SHEETS.find(t => t.id === id)?.name ?? '';
const areaOf = (id: string) => GROUPS.find(g => g.topics.some(t => t.id === id))?.name ?? '';
const href = (id: string, card?: number) => `#/${id}${card ? '/' + card : ''}`;
const doneKey = (id: string) => `rev:${id}:01`;
const confKey = (id: string) => `conf:${id}:01`;

// #/cheat-java and #/cheat-java/12 (card 12). Old links (#/spring-boot/03, #/cheat-java/01/4) still open the right sheet.
function parseHash(hash: string): Route | null {
  const m = hash.match(/^#\/([\w-]+)(?:\/(\w+))?(?:\/(\w+))?$/);
  if (!m) return null;
  const id = known(m[1]) ? m[1] : MOVED[m[1]];
  if (!id) return null;
  const card = !m[3] && m[2] && m[2] !== '01' && /^\d+$/.test(m[2]) ? +m[2] : undefined;
  const moved = card && CARD_MOVED[m[1]]?.[card];      // a renamed sheet whose card numbers changed (#/devops/30)
  if (moved) {
    const [to, num] = moved.includes('/') ? moved.split('/') : [id, moved];
    return { id: to, card: +num || undefined };
  }
  return { id, card: card || undefined };
}

// Saved ratings follow a renamed sheet (conf:devops:01 becomes conf:cheat-devops:01), here and in imported files.
const RENAMED: Record<string, string> = { devops: 'cheat-devops' };
const renameKey = (k: string) => k.replace(/^(rev|conf):([\w-]+):/, (all, kind, id) => RENAMED[id] ? `${kind}:${RENAMED[id]}:` : all);
for (const from of Object.keys(RENAMED)) for (const kind of ['rev', 'conf']) {
  const k = `${kind}:${from}:01`, v = store.get(k);
  if (v === null) continue;
  if (store.get(renameKey(k)) === null) store.set(renameKey(k), v);
  store.del(k);
}

function initialRoute(): Route {
  const fromHash = parseHash(location.hash);
  const last = parseHash('#/' + (store.get('last2') ?? ''));
  const r = fromHash ?? (last ? { id: last.id } : HOME);
  history.replaceState(null, '', href(r.id, r.card));
  return r;
}

@Component({
  selector: 'app-root',
  imports: [SheetView, ThemeToggle],
  host: { '(window:hashchange)': 'onHash()', '(window:keydown)': 'onKey($event)' },
  template: `
    <a class="skip" href="#main" (click)="skipToMain($event)">Skip to content</a>
    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</p>
    <header class="top">
      <button type="button" class="icon-btn menu" popovertarget="sidebar" aria-label="Open cheat sheet list">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <a class="logo" [href]="homeHref" aria-label="ReviseNotes home">
        <img class="logo-mark" src="icon.svg" alt="" width="28" height="28" />
        <span class="logo-text">ReviseNotes</span>
      </a>

      <div class="search" (focusout)="onSearchBlur($event)">
        <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input #searchBox type="search" placeholder="Search sheets" autocomplete="off" spellcheck="false"
               role="combobox" aria-label="Search cheat sheets" aria-controls="search-results" aria-autocomplete="list"
               [attr.aria-expanded]="showResults() && hits().length > 0" [attr.aria-activedescendant]="showResults() && hits().length ? 'hit-' + activeHit() : null"
               [value]="query()" (input)="onQuery($event)" (focus)="openSearch()" (keydown)="onSearchKey($event)" />
        <kbd aria-hidden="true">{{ shortcut }}</kbd>
        <span class="sr-only" role="status">{{ searchStatus() }}</span>
        @if (showResults()) {
          @if (hits().length) {
            <div class="results">
            <ul id="search-results" class="results-list" role="listbox" aria-label="Search results">
              @for (h of hits(); track h.href + h.title; let i = $index) {
                <li [id]="'hit-' + i" role="option" [attr.aria-selected]="i === activeHit()"
                    (mousedown)="$event.preventDefault()" (click)="go(h.href)" (mousemove)="activeHit.set(i)">
                  <span class="hit-kind">{{ h.kind }}</span>
                  <span class="hit-title">@for (p of marked(h.title); track $index) {@if (p.hit) {<mark>{{ p.t }}</mark>} @else {<span>{{ p.t }}</span>}}</span>
                  <span class="hit-where">{{ h.where }}</span>
                </li>
              }
            </ul>
            <p class="results-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>Esc</kbd> close</span></p>
            </div>
          } @else {
            <div class="results"><p class="no-hits">No matches for "{{ query().trim() }}"</p></div>
          }
        }
      </div>

      <button type="button" class="icon-btn always" (click)="random()" aria-label="Random card (r)" title="Random card (r): opens a card with its answer hidden, weighted to sheets you rated Shaky">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
      </button>
      <app-theme-toggle />
    </header>

    <div class="layout">
      <nav id="sidebar" #sidebar popover aria-label="Cheat sheets" (toggle)="onDrawerToggle($event)" (click)="onNavClick($event)">
        <!-- phone drawer: a header that stays put while the list scrolls, so there is always a way out -->
        <div class="drawer-head">
          <span class="drawer-title">Cheat sheets</span>
          <button type="button" class="drawer-close" popovertarget="sidebar" popovertargetaction="hide" aria-label="Close menu">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>

        @if (due().length) {
          <p class="label">Due for revision</p>
          <ul class="nav-list due">
            @for (d of due(); track d.id) {
              <li><a class="nav-item" [href]="'#/' + d.id" [attr.aria-current]="route().id === d.id ? 'page' : null" [class.active]="route().id === d.id">
                <span class="nav-name">{{ d.name }}</span><span class="due-days">{{ d.days }}d</span>
              </a></li>
            }
          </ul>
        }
        @for (g of groups; track g.name) {
          <p class="label">{{ g.name }}</p>
          <ul class="nav-list">
            @for (t of g.topics; track t.id) {
              @let here = route().id === t.id;
              @let lvl = rating(t.id)?.lvl;
              <li>
                <a class="nav-item" [href]="'#/' + t.id" [class.active]="here" [attr.aria-current]="here ? 'page' : null">
                  <span class="nav-name">{{ t.name }}</span>
                  @if (lvl) { <span class="dot" [attr.data-lvl]="lvl" role="img" [attr.aria-label]="'rated ' + levelName(lvl)"></span> }
                </a>
              </li>
            }
          </ul>
        }
        <p class="label">Your progress</p>
        <p class="nav-note">Ratings are saved in this browser. Move them to another device with a file.</p>
        <div class="data-actions">
          <button type="button" class="btn btn-outline" (click)="exportProgress()">Export</button>
          <button type="button" class="btn btn-outline" (click)="importFile.click()">Import</button>
          <input #importFile type="file" accept="application/json" hidden tabindex="-1" aria-hidden="true" (change)="importProgress($event)" />
        </div>
        <!-- desktop only (hidden on phones). Inside the nav so it sits in a landmark; it is drawn on the sidebar's edge. -->
        <div class="resizer" role="separator" tabindex="0" aria-orientation="vertical"
             aria-label="Resize sheet list (drag, arrow keys; double-click resets)"
             [attr.aria-valuenow]="sidebarW()" [attr.aria-valuemin]="minSidebarW" [attr.aria-valuemax]="maxSidebarW"
             (pointerdown)="startResize($event)" (keydown)="resizeKey($event)" (dblclick)="sidebarW.set(defaultSidebarW)"></div>
      </nav>

      <main class="main" id="main" tabindex="-1">
        @if (sheet(); as s) {
          <app-sheet [sheet]="s" [area]="area()" [base]="'#/' + route().id" [card]="route().card" [quizCard]="quizCard()"
                     [prev]="prev()" [next]="next()" [rating]="rating(route().id)" (rate)="rate($event)" />
        } @else if (error()) {
          <div class="state" role="alert">
            <h1>Couldn't load {{ name() }}</h1>
            <p>{{ error() }}</p>
            <button type="button" class="btn btn-primary" (click)="retry()">Try again</button>
          </div>
        } @else {
          <div class="state skeleton" role="status" aria-busy="true" aria-label="Loading cheat sheet">
            <span></span><span></span><span></span><span></span>
          </div>
        }
      </main>
    </div>
  `,
})
export class App {
  protected readonly groups = GROUPS;
  protected readonly homeHref = href(HOME.id);
  protected readonly shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';

  protected readonly route = signal(initialRoute());
  protected readonly sheets = signal<Partial<Record<string, Sheet>>>({});
  protected readonly error = signal('');
  private readonly progressTick = signal(0);
  protected readonly announcement = signal('');   // polite live region: "<sheet title>" after each navigation
  private announcedId = '';
  protected readonly quizCard = signal<number | undefined>(undefined);   // set by "random card": that card starts hidden

  protected readonly name = computed(() => nameOf(this.route().id));
  protected readonly area = computed(() => areaOf(this.route().id));
  protected readonly sheet = computed(() => this.sheets()[this.route().id]);
  private readonly position = computed(() => SHEETS.findIndex(t => t.id === this.route().id));
  protected readonly prev = computed<PageLink | undefined>(() => {
    const t = SHEETS[this.position() - 1];
    return t && { href: href(t.id), label: t.name, hint: 'Previous sheet' };
  });
  protected readonly next = computed<PageLink | undefined>(() => {
    const t = SHEETS[this.position() + 1];
    return t && { href: href(t.id), label: t.name, hint: 'Next sheet' };
  });

  // Search over every sheet: sheet titles, card titles and text, and the follow-up questions.
  protected readonly query = signal('');
  protected readonly searchOpen = signal(false);
  protected readonly activeHit = signal(0);
  private readonly index = computed(() => {
    const hits: Hit[] = [];
    for (const t of SHEETS) {
      const s = this.sheets()[t.id];
      if (!s) continue;
      hits.push({ kind: 'Sheet', title: s.title, where: t.name, href: href(t.id), hay: `${t.name} ${s.title} ${s.sub}`.toLowerCase() });
      for (const c of s.cards) {
        hits.push({ kind: 'Card', title: c.title, where: t.name, href: href(t.id, c.num), hay: `${t.name} ${c.text}`.toLowerCase() });
        for (const b of c.blocks) if (b.k === 'asks') for (const a of b.items) hits.push({ kind: 'Asked', title: a.text, where: `${t.name} › ${c.title}`, href: href(t.id, c.num), hay: `${a.text} ${t.name}`.toLowerCase() });
      }
    }
    return hits;
  });
  protected readonly hits = computed(() => {
    const terms = this.query().trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    const rank = { Sheet: 0, Card: 1, Asked: 2 };
    return this.index()
      .filter(h => terms.every(term => h.hay.includes(term)))
      .map(h => ({ h, inTitle: terms.every(term => h.title.toLowerCase().includes(term)) }))
      .sort((x, y) => +y.inTitle - +x.inTitle || rank[x.h.kind] - rank[y.h.kind] || x.h.title.length - y.h.title.length)
      .map(x => x.h)
      .slice(0, 8);
  });
  // A result title split into plain and matched parts, so each search term gets the highlighter. Text only: no innerHTML.
  protected marked(title: string) {
    const terms = this.query().trim().toLowerCase().split(/\s+/).filter(Boolean);
    const lower = title.toLowerCase(), hit = new Array<boolean>(title.length).fill(false);
    for (const term of terms) for (let i = lower.indexOf(term); i !== -1; i = lower.indexOf(term, i + term.length)) hit.fill(true, i, i + term.length);
    const parts: { t: string; hit: boolean }[] = [];
    for (let i = 0; i < title.length; i++) {
      if (parts.at(-1)?.hit === hit[i]) parts.at(-1)!.t += title[i];
      else parts.push({ t: title[i], hit: hit[i] });
    }
    return parts;
  }
  protected readonly showResults = computed(() => this.searchOpen() && this.query().trim().length > 0);
  protected readonly searchStatus = computed(() => {
    if (!this.showResults()) return '';
    const n = this.hits().length;
    return n ? `${n} ${n === 1 ? 'result' : 'results'}` : 'No matches';
  });

  private readonly searchBox = viewChild.required<ElementRef<HTMLInputElement>>('searchBox');
  private readonly sidebar = viewChild.required<ElementRef<HTMLElement>>('sidebar');

  // Resizable sidebar (desktop): width in px, remembered in localStorage.
  protected readonly minSidebarW = 200;
  protected readonly maxSidebarW = 560;
  protected readonly defaultSidebarW = 288;
  protected readonly sidebarW = signal(this.clampW(Number(store.get('sidebarW')) || this.defaultSidebarW));

  constructor() {
    effect(() => {
      const w = this.sidebarW();
      document.documentElement.style.setProperty('--sidebar-w', `${w}px`);
      store.set('sidebarW', String(w));
    });
    effect(() => {
      const r = this.route();
      untracked(() => this.ensure(r.id));
      store.set('last2', r.id);
    });
    // Keep the open sheet visible in the sidebar whenever it changes.
    effect(() => { this.sheet(); untracked(() => this.revealActive()); });
    effect(() => {
      const s = this.sheet();
      document.title = s ? `${s.title} · ReviseNotes` : 'ReviseNotes';
      // Hash routing never reloads the page, so a screen reader hears nothing when the sheet changes: announce it.
      // Not on first load (the browser already reads the title).
      const id = s ? this.route().id : '';
      untracked(() => {
        if (id && id !== this.announcedId) {
          if (this.announcedId !== '') this.announcement.set(s!.title);
          this.announcedId = id;
        }
      });
    });
    // Load the other sheets in the background: search, the due list and "random card" need them.
    afterNextRender(() => setTimeout(() => SHEETS.forEach(t => this.ensure(t.id)), 400));
  }

  private async ensure(id: string) {
    if (this.sheets()[id]) return;
    try {
      const s = await loadSheet(id);
      this.sheets.update(all => ({ ...all, [id]: s }));
    } catch (e) {
      if (id === this.route().id) this.error.set(`The notes file could not be fetched (${(e as Error).message}). Check that the app is running, then try again.`);
    }
  }

  // href="#main" would hijack the hash router, so the skip link focuses <main> instead.
  protected skipToMain(e: Event) {
    e.preventDefault();
    document.getElementById('main')?.focus({ preventScroll: true });
    document.getElementById('main')?.scrollIntoView({ block: 'start' });
  }

  protected retry() { this.error.set(''); this.ensure(this.route().id); }

  protected onHash() {
    const r = parseHash(location.hash);
    if (!r) { history.replaceState(null, '', href(HOME.id)); this.route.set(HOME); }
    else {
      // legacy links (#/rag-2, #/devops/40) are rewritten in place, so the address names the card actually shown
      if (location.hash !== href(r.id, r.card)) history.replaceState(null, '', href(r.id, r.card));
      this.route.set(r);
    }
    if (this.quizCard() !== r?.card) this.quizCard.set(undefined);
    const nav = this.sidebar().nativeElement;
    if (nav.matches(':popover-open')) nav.hidePopover();
  }

  // Keep the open sheet visible in the sidebar (and centred when the phone drawer opens).
  private revealActive(center = false) {
    requestAnimationFrame(() => {
      const nav = this.sidebar().nativeElement;
      const a = nav.querySelector<HTMLElement>('a.active:not(.due a)') ?? nav.querySelector<HTMLElement>('a.active');
      if (!a) return;
      // measured against the sidebar itself: offsetTop is relative to the positioned list, not the sidebar
      const top = a.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop, bottom = top + a.offsetHeight;
      if (center || top < nav.scrollTop || bottom > nav.scrollTop + nav.clientHeight) nav.scrollTop = top - nav.clientHeight / 2;
    });
  }
  protected onDrawerToggle(e: Event) { if ((e as ToggleEvent).newState === 'open') this.revealActive(true); }

  private clampW(w: number) { return Math.round(Math.min(this.maxSidebarW, Math.max(this.minSidebarW, w))); }
  protected startResize(e: PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    const handle = e.currentTarget as HTMLElement;
    const startX = e.clientX, startW = this.sidebarW();
    const move = (m: PointerEvent) => this.sidebarW.set(this.clampW(startW + m.clientX - startX));
    const stop = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', stop);
      handle.removeEventListener('pointercancel', stop);
      document.body.classList.remove('resizing');
    };
    handle.setPointerCapture(e.pointerId);        // keep getting moves after the pointer leaves the thin handle
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
    document.body.classList.add('resizing');
  }
  protected resizeKey(e: KeyboardEvent) {
    const w = this.sidebarW(), step = e.shiftKey ? 48 : 16;
    const next = e.key === 'ArrowLeft' ? w - step : e.key === 'ArrowRight' ? w + step
      : e.key === 'Home' ? this.minSidebarW : e.key === 'End' ? this.maxSidebarW : null;
    if (next === null) return;
    e.preventDefault();
    this.sidebarW.set(this.clampW(next));
  }

  // Phone drawer: close on any link tap, including the page you are already on (no hashchange fires then).
  protected onNavClick(e: MouseEvent) {
    const nav = this.sidebar().nativeElement;
    if ((e.target as Element).closest('a') && nav.matches(':popover-open')) nav.hidePopover();
  }

  // Progress: one rating per sheet (Shaky / OK / Solid) and the date. Rating a sheet also marks it revised.
  protected readonly levelName = (lvl: number) => ['', 'Shaky', 'OK', 'Solid'][lvl];
  protected rating(id: string): Rating | null {
    this.progressTick();
    const v = store.get(confKey(id));
    if (!v) return null;
    const [lvl, date] = v.split('|');
    return { lvl: +lvl, date };
  }
  protected rate(lvl: number) {
    const id = this.route().id;
    if (this.rating(id)?.lvl === lvl) { store.del(confKey(id)); store.del(doneKey(id)); }   // tap the chosen level again to clear it
    else { store.set(confKey(id), `${lvl}|${new Date().toISOString().slice(0, 10)}`); store.set(doneKey(id), '1'); }
    this.progressTick.update(v => v + 1);
  }
  // Spaced revision: shaky sheets come back after 2 days, OK after 7, solid after 21.
  protected readonly due = computed(() => {
    const gap = [2, 7, 21], out: { id: string; name: string; lvl: number; days: number }[] = [];
    for (const t of SHEETS) {
      const r = this.rating(t.id);
      const days = r ? Math.floor((Date.now() - Date.parse(r.date)) / 864e5) : 0;
      if (r && days >= gap[r.lvl - 1]) out.push({ id: t.id, name: t.name, lvl: r.lvl, days });
    }
    return out.sort((a, b) => a.lvl - b.lvl || b.days - a.days).slice(0, 6);
  });

  // "Random card": a card from any loaded sheet, opened with its answer hidden. Shaky sheets are picked more often.
  protected random() {
    SHEETS.forEach(t => this.ensure(t.id));
    const all = SHEETS.flatMap(t => (this.sheets()[t.id]?.cards ?? []).map(c => ({ id: t.id, num: c.num })));
    if (!all.length) return;
    const weak = all.filter(c => this.rating(c.id)?.lvl === 1);
    const pool = weak.length && Math.random() < 0.6 ? weak : all;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    this.quizCard.set(pick.num);
    this.go(href(pick.id, pick.num));
  }
  protected exportProgress() {
    const o: Record<string, string> = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (/^(rev|conf):/.test(k)) o[k] = localStorage.getItem(k)!; } } catch { /* blocked */ }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' }));
    a.download = 'revisenotes-progress.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  protected async importProgress(e: Event) {
    const input = e.target as HTMLInputElement, f = input.files?.[0];
    if (!f) return;
    try { for (const [k, v] of Object.entries(JSON.parse(await f.text()))) if (/^(rev|conf):/.test(k) && typeof v === 'string') store.set(renameKey(k), v); } catch { /* not a progress file */ }
    this.progressTick.update(v => v + 1);
    input.value = '';
  }

  protected openSearch() { this.searchOpen.set(true); SHEETS.forEach(t => this.ensure(t.id)); }
  protected onQuery(e: Event) { this.query.set((e.target as HTMLInputElement).value); this.activeHit.set(0); this.searchOpen.set(true); }
  protected onSearchBlur(e: FocusEvent) {
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) this.searchOpen.set(false);
  }
  protected onSearchKey(e: KeyboardEvent) {
    const n = this.hits().length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); this.activeHit.set((this.activeHit() + 1) % n); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); this.activeHit.set((this.activeHit() - 1 + n) % n); }
    else if (e.key === 'Enter' && n) { e.preventDefault(); this.go(this.hits()[this.activeHit()].href); }
    else if (e.key === 'Escape') { this.query.set(''); this.searchBox().nativeElement.blur(); }
  }
  protected go(target: string) {
    this.query.set('');
    this.searchOpen.set(false);
    this.searchBox().nativeElement.blur();
    if (location.hash === target) this.onHash(); else location.hash = target;
  }
  protected onKey(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.searchBox().nativeElement.focus();
      return;
    }
    if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'j' && this.next()) location.hash = this.next()!.href;
    else if (e.key === 'k' && this.prev()) location.hash = this.prev()!.href;
    else if (e.key === 'r') this.random();
  }
}
