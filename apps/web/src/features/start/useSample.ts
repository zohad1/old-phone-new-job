import { useEffect, useState } from 'react';

const SCENES = [
  { watts: 180, text: 'Fridge, fans and lights' },
  { watts: 930, text: 'The water pump came on' },
  { watts: 2730, text: 'The kettle came on too' },
  { watts: 930, text: 'The kettle is done' },
] as const;
const SCENE = 4200;

/** A home for the picture on the start page. Its light blinks as fast as a real one would. */
export function useSample() {
  const [scene, setScene] = useState(0);
  const [flash, setFlash] = useState(0);
  const now = SCENES[scene % SCENES.length] ?? SCENES[0];

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setScene((before) => before + 1), SCENE);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const gap = 3.6e9 / (3200 * now.watts);
    const timer = setInterval(() => setFlash((before) => before + 1), gap);
    return () => clearInterval(timer);
  }, [now.watts]);

  return { ...now, flash };
}
