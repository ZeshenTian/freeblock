export const traits = ['calm', 'playful', 'appetite'];
export const destinations = ['mod_corner_cafe', 'mod_retro_arcade', 'mod_ramen_shop'];

export function readCard(data) {
  if (
    data?.version !== 1 ||
    typeof data.name !== 'string' ||
    !data.name.trim() ||
    data.name.length > 24 ||
    /[\u0000-\u001f]/.test(data.name)
  )
    throw Error('Invalid character card');
  const card = { version: 1, name: data.name.trim() };
  for (const key of traits) {
    const n = data[key];
    if (!Number.isInteger(n) || n < 0 || n > 100) throw Error('Invalid trait');
    card[key] = n;
  }
  return card;
}

export function decide(input) {
  const card = readCard(input);
  const scores = traits.map((key) => card[key]);
  const choice = scores.indexOf(Math.max(...scores));
  return {
    moduleId: destinations[choice],
    speed: 1.65 + (card.playful - card.calm) * 0.005,
    dwell: 4 + card.calm * 0.06,
  };
}
