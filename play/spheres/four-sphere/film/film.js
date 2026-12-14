// Plain scripts so the film also works from a file:// URL. No DOM or Three.js here.
const Film = (() => {
  const chapters = [];
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const ramp = (s, a, b) => {
    const t = clamp((s-a)/(b-a), 0, 1);
    return t*t*(3-2*t);
  };

  // First cue must start at zero. Later cues replace it, including on a backward seek.
  function register(chapter) {
    const start = chapters.at(-1)?.end ?? 0;
    const { id, end, cues, sample, mount } = chapter;
    if (!id || chapters.some(c => c.id === id) || !(end > start))
      throw Error('Invalid chapter or end time: ' + id);
    if (typeof sample !== 'function' || cues[0]?.[0] !== 0 ||
        cues.some(([s,text],i) => !text || s >= end-start || (i && s <= cues[i-1][0])))
      throw Error('Check sample() and local cue times in ' + id);
    if (mount && typeof mount !== 'function') throw Error('Invalid mount in ' + id);
    chapters.push({ ...chapter, start, duration: end-start, index: chapters.length });
  }

  function frame(seconds, edits = {}) {
    const at = clamp(seconds, 0, chapters.at(-1).end);
    const chapter = chapters.find(c => at < c.end) ?? chapters.at(-1);
    const local = at - chapter.start;
    const caption = chapter.cues.findLast(([s]) => s <= local)[1];
    return { at, chapter, local, caption, state: chapter.sample(local, edits) };
  }

  // Do not automatically play into an unfinished chapter.
  function playEnd(index) {
    let current = chapters[index];
    if (!current.mount) return current.end - 0.001;
    while (chapters[current.index+1]?.mount) current = chapters[current.index+1];
    return current.end;
  }

  return { chapters, register, ramp, clamp, frame, playEnd };
})();
