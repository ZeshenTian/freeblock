import {importCard} from '../../client/soul-core/index.js';

// Convert the five Soul sliders to six ordinal decision weights. Never import prompts or private notes.
export function personality(json) {
  const {card,legacy}=importCard(json);
  if (legacy) throw Error('Expected a Soul card with all five numeric sliders');
  const {temper,bravery,curiosity,friendliness,orderliness}=card.data.gtaPersonality;
  const level=n=>1+Math.round(n/25);
  return {
    extraversion:level(friendliness),
    ambition:level((bravery+curiosity)/2),
    risk:level(bravery),
    altruism:level((friendliness+100-temper)/2),
    thrift:level((orderliness+100-bravery)/2),
    duty:level(orderliness),
  };
}
