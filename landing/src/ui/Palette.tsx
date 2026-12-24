import { useEffect, useMemo, useRef, useState } from 'react';
import { content } from '../content';
import { STOPS, stopAt } from '../lib/career';
import { caseHref, caseSlugIn } from '../lib/caseLinks';
import { isPaletteKey, PALETTE_OPEN } from '../lib/keys';
import { getMusic, select, toggle, TRACKS } from '../lib/music';
import { jumpToCareer, jumpToElement, scrollToElement } from '../lib/scroll';
import { viewHref } from '../lib/view';

interface Command {
  group: string;
  label: string;
  /** Said after the label, quietly: where it goes or what it is. */
  hint?: string;
  /** Extra words to find it by. */
  words?: string;
  run: () => void;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // No clipboard permission: leave it to the mail link.
    location.href = `mailto:${text}`;
  }
}

/** A case study that is open over the page is closed before going anywhere else. */
function leaveCaseStudy() {
  if (!caseSlugIn(location.hash)) return;
  history.replaceState(null, '', location.pathname + location.search);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

function commands(simple: boolean): Command[] {
  // The story is some twenty screens long, so there a section is jumped to
  // behind the veil; in the simple view it is an ordinary scroll.
  const to = (id: string) => () => {
    leaveCaseStudy();
    if (simple) scrollToElement(id);
    else if (id === '#top') jumpToElement('#sequence');
    // The work section opens on a full-screen title; the others start with a heading the nav would cover.
    else jumpToElement(id, id === '#work' ? 0 : 88);
  };
  const toStop = (i: number) => () => {
    leaveCaseStudy();
    if (simple) scrollToElement('#experience');
    else jumpToCareer(stopAt(i));
  };
  const open = (href: string) => () => window.open(href, '_blank', 'noopener');
  const { contact, experience, skills, education } = content;

  return [
    { group: 'Go to', label: 'Start', hint: 'top of the page', words: 'home intro hero', run: to('#top') },
    { group: 'Go to', label: experience.title, hint: 'roles and dates', words: 'career jobs flight log', run: toStop(0) },
    { group: 'Go to', label: 'Selected work', hint: 'featured projects', words: 'projects portfolio', run: to('#work') },
    { group: 'Go to', label: 'More work', hint: 'the other projects', words: 'projects', run: to('#more-work') },
    { group: 'Go to', label: 'Live from GitHub', hint: 'latest pushes and contributions', words: 'repos repositories commits activity code', run: to('#github') },
    { group: 'Go to', label: skills.title, hint: 'languages and tools', words: 'stack tech', run: to('#skills') },
    { group: 'Go to', label: education.title, hint: 'degree and certifications', words: 'college certificates', run: to('#education') },
    { group: 'Go to', label: 'Achievements', words: 'awards hackathon', run: to('#achievements') },
    { group: 'Go to', label: 'Contact', hint: 'say hello', words: 'email hire', run: to('#contact') },

    ...content.projects.flatMap((p) => {
      const slug = 'caseStudy' in p ? p.caseStudy : undefined;
      if (!slug) return [];
      return [
        {
          group: 'Case studies',
          label: p.title,
          hint: p.kind,
          words: 'case study write-up',
          // From one case study to another the entry is replaced, so Back still leaves them.
          run: () => void (caseSlugIn(location.hash) ? location.replace(caseHref(slug)) : (location.hash = caseHref(slug))),
        },
      ];
    }),

    ...STOPS.map((s, i) => ({ group: experience.title, label: s.role, hint: s.org, words: `${s.short} ${s.period}`, run: toStop(i) })).reverse(),

    ...contact.links.map((l) => ({
      group: 'Links',
      label: l.label,
      hint: l.href.startsWith('/') ? 'opens the PDF' : new URL(l.href).hostname.replace(/^www\./, ''),
      words: l.label === 'Résumé' ? 'resume cv pdf' : 'profile',
      run: open(l.href),
    })),
    { group: 'Links', label: 'Copy email address', hint: contact.email, words: 'mail contact', run: () => void copyText(contact.email) },
    { group: 'Links', label: 'Write an email', hint: 'opens your mail app', words: 'mail contact hire', run: () => (location.href = `mailto:${contact.email}`) },

    // The record player shows no list of songs, so the palette is where one is skipped by name.
    ...(TRACKS.length
      ? [
          { group: 'Music', label: 'Play or stop the music', hint: 'the record player under the menu', words: 'song sound audio vinyl turntable pause start', run: toggle },
          { group: 'Music', label: 'Next song', hint: 'and play it', words: 'track skip record forward', run: () => select(getMusic().index + 1, true) },
          { group: 'Music', label: 'Previous song', hint: 'and play it', words: 'track back record last', run: () => select(getMusic().index - 1, true) },
        ]
      : []),

    simple
      ? { group: 'View', label: 'Full 3D experience', hint: 'scroll-driven, with motion', words: 'switch story', run: () => (location.href = viewHref('full')) }
      : { group: 'View', label: 'Simple view', hint: 'no 3D, straight to the content', words: 'switch plain reduced motion', run: () => (location.href = viewHref('simple')) },
  ];
}

/**
 * The command palette: ⌘K (Ctrl K) opens a list of everywhere the site can go
 * (sections, career stops, case studies, links) and the music's controls,
 * filtered as you type.
 *
 * It is a modal <dialog>: the browser keeps focus inside, makes the page
 * behind inert, and closes it on Escape.
 *
 * Its script loads the first time it is asked for (see App), so it starts open.
 */
export function Palette({ simple }: { simple: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const all = useMemo(() => commands(simple), [simple]);

  const found = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return all;
    return all.filter((c) => {
      const text = `${c.label} ${c.group} ${c.hint ?? ''} ${c.words ?? ''}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [all, query]);

  useEffect(() => {
    const show = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if (!isPaletteKey(e)) return;
      e.preventDefault();
      setOpen((o) => !o);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(PALETTE_OPEN, show);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(PALETTE_OPEN, show);
    };
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setQuery('');
      setAt(0);
      d.showModal();
      input.current?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  // Keep the chosen row in view as the arrows move it.
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [at, found]);

  const run = (c: Command | undefined) => {
    if (!c) return;
    setOpen(false);
    dialog.current?.close();
    c.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const n = found.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (n) setAt((i) => (i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      setAt(e.key === 'Home' ? 0 : Math.max(0, n - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(found[at]);
    }
  };

  // Rows in the order found, under their group's name.
  const groups: { name: string; rows: { c: Command; i: number }[] }[] = [];
  found.forEach((c, i) => {
    const last = groups[groups.length - 1];
    if (last && last.name === c.group) last.rows.push({ c, i });
    else groups.push({ name: c.group, rows: [{ c, i }] });
  });

  return (
    <dialog
      ref={dialog}
      className="palette"
      aria-label="Jump to anything on the site"
      data-lenis-prevent
      onClose={() => setOpen(false)}
      // A click on the dimmed page behind closes it.
      onClick={(e) => e.target === dialog.current && setOpen(false)}
      onKeyDown={onKeyDown}
    >
      <div className="palette__search">
        <span className="palette__glass" aria-hidden="true" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={found.length ? `palette-${at}` : undefined}
          aria-label="Jump to"
          placeholder="Jump to a section, project or link…"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }}
        />
        <kbd>esc</kbd>
      </div>

      <div className="palette__list" id="palette-list" role="listbox" ref={list} aria-label="Places and actions">
        {groups.map((g) => (
          <div key={g.name} role="group" aria-label={g.name}>
            <p className="palette__group" aria-hidden="true">
              {g.name}
            </p>
            {g.rows.map(({ c, i }) => (
              <div
                key={`${c.group}-${c.label}`}
                id={`palette-${i}`}
                role="option"
                aria-selected={i === at}
                className="palette__row"
                onPointerMove={() => i !== at && setAt(i)}
                onClick={() => run(c)}
              >
                <span>{c.label}</span>
                {c.hint && <small>{c.hint}</small>}
              </div>
            ))}
          </div>
        ))}
        {found.length === 0 && <p className="palette__none">Nothing on the site matches “{query}”.</p>}
      </div>

      <footer className="palette__foot" aria-hidden="true">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> move
        </span>
        <span>
          <kbd>↵</kbd> go
        </span>
        {!simple && (
          <span className="palette__tip">
            On the page, <kbd>←</kbd>
            <kbd>→</kbd> step through experience and projects
          </span>
        )}
      </footer>
    </dialog>
  );
}
