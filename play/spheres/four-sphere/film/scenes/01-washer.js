// Reference shot. All times here are chapter-local except end.
Film.register({
  id: 'washer', title: 'A missing disk', end: 55, kind: '2D model',
  cues: [
    [0, 'The thread must stay on the green sheet. Can you pull it down to a point?'],
    [10, 'It stops. A trip around the hole cannot shrink without leaving the sheet.'],
    [20, 'Keep the thread where it is. Change only the space around it.'],
    [26, 'The center is filled. The thread can now cross the old rim.'],
    [37, 'The entire loop contracts to a point.'],
    [45, 'Start again with a hole. Would adding height change the answer?']
  ],
  controls: Washer.controls,
  sample(s, edits) {
    return Washer.sample({
      pull: (0.385*Film.ramp(s,3,11) + 0.615*Film.ramp(s,28,37)) * (1-Film.ramp(s,40,45)),
      filled: s >= 26 && s < 46
    }, edits);
  },
  mount: Washer.mount
});
