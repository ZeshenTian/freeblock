// A wish is a trade to practise. Experience lowers urgency once the resident has tried it.
const practice = {
  Marta:['books'], Gino:['bakery'], Leo:['bakery'], Gabriella:['bakery'],
  Arturo:['dock'], Bianca:['books'], Ada:['bakery'], Nora:['books'],
  Luca:['dock'], Sofia:['books','bakery'],
};
export function rankPlans(w, person, options) {
  const interests = practice[person.id] ?? [];
  for (const option of options) {
    if (option.kind !== 'work' || option.place || !interests.includes(option.shop)) continue;
    // The first morning uses the resident's initial skill distribution.
    if (w.day > 1) option.score += (1 + person.traits.ambition / 2) / (1 + person.attendance[option.shop]);
  }
  if (!person.shift && person.appointment === w.day && w.t >= 50 && w.t < 100) {
    const place = ['rail','portrait','lookout','west','east'].find(key =>
      !w.list.some(q => q.task?.place === key));
    if (place) {
      options.push({kind:'visit', label:'去花桥赴约', why:'答应了今天在花桥见面。', score:70,
        place, seconds:8, energy:-3, appointment:true});
    }
  }
  return options.sort((a,b)=>b.score-a.score);
}
