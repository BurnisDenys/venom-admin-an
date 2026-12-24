'use client';
import { useEffect } from 'react';
import { initLanding, nicheFromUrl } from '../lib/landing';

export default function LandingEffects() {
  useEffect(() => initLanding(nicheFromUrl()), []);
  return null;
}
