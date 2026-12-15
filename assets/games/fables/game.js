import { runStoryGame } from '../shared/story-game.js';
import { makeStage } from './stage.js';
import * as rules from './rules.js';
import { icon } from '../shared/icons.js';

// Short retellings for learners, available from the menu and after each chapter.
const chapters = [
  {
    name: 'The crow',
    complete: 'Chapter one complete',
    art: './cheese.svg',
    title: 'Le Corbeau et le Renard',
    text: 'Sur une branche, le corbeau tient un fromage dans son bec. Le renard lui demande de chanter. Le corbeau ouvre le bec et le renard attrape le fromage !',
    en: 'On a branch, the crow holds a cheese in his beak. The fox asks him to sing. The crow opens his beak and the fox catches the cheese!',
  },
  {
    name: 'The race',
    complete: 'Chapter two complete',
    art: './race.svg',
    title: 'Le Lièvre et la Tortue',
    text: 'Le lièvre et la tortue font la course. Le lièvre prend son temps. La tortue avance pas à pas et arrive la première.',
    en: 'The hare and the tortoise race. The hare takes his time. The tortoise moves forward step by step and finishes first.',
  },
  {
    name: 'The lion',
    art: './net.svg',
    title: 'Le Lion et le Rat',
    text: 'Dans la forêt, le lion laisse partir un petit rat. Un jour, le lion tombe dans un filet. Le rat ronge les cordes et libère son ami.',
    en: 'In the forest, the lion lets a little rat go. One day, the lion gets caught in a net. The rat gnaws through the ropes and frees his friend.',
  },
];
function storyLine(index) {
  const c = chapters[index];
  return `<article class="fable">
    <img alt="" src="${c.art}" width="118" height="118">
    <div><h3 lang="fr">${c.title}</h3>
      <p lang="fr">${c.text}</p>
      <button class="narrate" data-go="narrate" data-id="${index}" aria-label="Listen to ${c.title}">${icon('sound')} Listen</button>
      <details><summary>English</summary><p>${c.en}</p></details>
    </div>
  </article>`;
}

runStoryGame({
  locale: 'fr-FR',
  language: 'French',
  storage: 'fables:1',
  makeStage,
  rules,
  dictationMode: true,
  typing: {
    keys: rules.frenchKey,
    label: 'Accent help',
    description: 'Accept e for é, c for ç and oe for œ. Turn off for exact spelling.',
    guide: 'Accents optional · Return to pause',
    strictGuide: 'Type accents as shown · Return to pause',
    help: 'You can type <b>e</b> for <b>é</b> and <b>oe</b> for <b>œ</b>.',
    strictHelp: 'Type accents and ligatures as shown.',
    tip: ' Use <b>éç</b> on the screen keyboard for one accented letter. Both forms of the apostrophe work.',
    fold: (s) =>
      s
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .replaceAll('œ', 'oe')
        .replaceAll('æ', 'ae')
        .replace(/[’']/g, ''),
  },
  tale: {
    chapters,
    storyLine,
    title: 'The fables',
    intro:
      '<p>Three tales by Jean de La Fontaine, retold in simple French. Listen to each one, then see how much you understood.</p>',
    practice: 'Practise fable words',
    category: 'Fables',
    task: '<b>Type the French words</b> above each animal to return it to the book. Include the article, as in <b lang="fr">le renard</b>. The last letter completes your answer.',
    goal: '<b>Finish three chapters</b> and hear each fable in French.',
    ending: 'The book is complete!',
    unit: 'Words',
  },
});
