for (const response of [4, 12, 60]) {
  let v = 0,
    x = 0,
    peak = 0,
    release = 0;
  for (let i = 0; i < 120; i++) {
    let before = v;
    v += ((i < 30 ? 6 : 0) - v) * (1 - Math.exp(-response / 60));
    peak = Math.max(peak, Math.abs(before - v));
    x += v / 60;
    if (i === 29) release = x;
  }
  console.log({ response, release, drift: x - release, peak });
}
