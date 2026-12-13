/* eslint-disable */
// @ts-nocheck
  const submit = (next: string) => {
    setValue(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const q = next.trim();
      router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
    }, 250);
  };
