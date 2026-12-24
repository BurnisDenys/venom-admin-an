'use client';
import { useEffect, useState } from 'react';
import { NICHES, applyNiche, nicheFromUrl } from '../lib/landing';

export default function NicheSwitcher() {
  const [active, setActive] = useState('werkstatt');
  const [show, setShow] = useState(false);

  useEffect(() => {
    setActive(nicheFromUrl());
    const onScroll = () => setShow(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const pick = (k) => {
    setActive(k);
    applyNiche(k);
    const url = new URL(window.location.href);
    if (k === 'werkstatt') url.searchParams.delete('branche');
    else url.searchParams.set('branche', k);
    window.history.replaceState(null, '', url);
  };

  return (
    <div className={'sw' + (show ? ' show' : '')} role="group" aria-label="Demo-Branche wechseln">
      <span>Demo-Branche</span>
      {NICHES.map((n) => (
        <button
          key={n.k}
          type="button"
          className={n.k === active ? 'on' : ''}
          aria-pressed={n.k === active}
          onClick={() => pick(n.k)}
        >
          <i className="e">{n.e}</i> <i className="t">{n.l}</i>
        </button>
      ))}
    </div>
  );
}
