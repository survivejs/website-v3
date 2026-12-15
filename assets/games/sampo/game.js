import { runStoryGame } from '../shared/story-game.js';
import { makeStage } from './stage.js';
import * as rules from './rules.js';
import { icon } from '../shared/icons.js';

// The three chapters follow the forging, music and fragments of the Sampo.
// The player gathering its pieces is original to this game.
const chapters = [
  {
    name: 'The forge',
    fi: 'seppä',
    meaning: 'blacksmith',
    text: 'Ilmarinen, a master smith, forges the Sampo for Louhi, the mistress of Pohjola. It brings wealth to its owner.',
    symbol: 'forge',
  },
  {
    name: 'The song',
    fi: 'kantele',
    meaning: 'Finnish zither',
    text: 'Väinämöinen makes a kantele from the jawbone of a great pike. When he plays, animals and forest spirits gather to listen.',
    symbol: 'harp',
  },
  {
    name: 'The sea',
    fi: 'meri',
    meaning: 'sea',
    text: 'The Sampo falls into the sea and shatters. Väinämöinen gathers some of the pieces and sows them. Barley and rye grow from them.',
    symbol: 'water',
  },
];
function storyLine(index, recap = false) {
  const c = chapters[index];
  return (
    '<div class="myth ' +
    (recap ? 'recap' : '') +
    '">' +
    icon(c.symbol) +
    '<div><b lang="fi">' +
    c.fi +
    '</b> <span>· ' +
    c.meaning +
    '</span><p>' +
    c.text +
    '</p></div></div>'
  );
}
runStoryGame({
  locale: 'fi-FI',
  language: 'Finnish',
  storage: 'sampo:1',
  makeStage,
  rules,
  typing: {
    keys: /^[a-zA-ZäöÄÖ ]$/,
    label: 'Keyboard shortcuts',
    description: 'Accept ae for ä and oe for ö. Double vowels still count.',
    guide: 'ä = ae · ö = oe · Return to pause',
    strictGuide: 'Type ä and ö as written · Return to pause',
    help: 'You can type <b>ae</b> for <b>ä</b> and <b>oe</b> for <b>ö</b>.',
    strictHelp: 'Type <b>ä</b> and <b>ö</b> as written.',
    tip: ' Type both u’s in <b lang="fi">kuusi</b> (spruce).',
    fold: (s) => s,
    alt: (s) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe'),
  },
  tale: {
    chapters,
    storyLine,
    title: 'The Kalevala',
    intro:
      '<p class="story-intro">The Finnish epic grew from songs passed down by Finnish and Karelian singers. Three moments inspired this game.</p>',
    source:
      '<a class="source" href="https://kalevalaseura.fi/en/what-happens-in-the-kalevala/" target="_blank" rel="noopener noreferrer">Read the story at the Kalevala Society</a>',
    practice: 'Practise folklore words',
    category: 'Folklore',
    task: '<b>Type the Finnish word</b> above a forest spirit to collect a piece of the Sampo. The last letter collects it automatically.',
    goal: '<b>Finish three chapters</b> to restore the Sampo.',
    ending: 'The Sampo is whole!',
    unit: 'Fragments',
  },
});
