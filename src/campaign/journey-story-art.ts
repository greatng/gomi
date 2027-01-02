import { chapterProps } from './chapter-scenes'
import { portrait } from '../characters/portraits'
import { journeyStory, localizedLine } from './journey-story'

const chapterLandscapes = [
  ['#f3d1cf', '#c27687', 'M0 22h9v-7h7v-4h11v5h6v6h-8v7h-4v-7H0z'],
  ['#fde4ab', '#b55749', 'M0 11h34v3H0zM2 14h6v8H2zM12 14h6v8h-6zM22 14h6v8h-6z'],
  ['#e4edc2', '#68918a', 'M2 11h31v18H2zM5 14v12h25V14zM14 17h13v2H14zM10 21h17v2H10z'],
  ['#f3dda6', '#639277', 'M1 11h31v3H1zM4 15h3v7H4zM10 16h4v6h-4zM17 14h4v8h-4zM24 16h5v6h-5zM1 23h31v3H1z'],
  ['#d8ece8', '#69838e', 'M0 13h28v4h4v3h4v8H0zM4 16v5h6v-5zM13 16v5h6v-5zM22 16v5h6v-5z'],
  ['#8881a4', '#ffb36c', 'M0 7h36v2H0zM6 9h2v4H6zM3 13h8v7H3zM26 9h2v6h-2zM23 15h8v7h-8z'],
  ['#e6dcb5', '#81828c', 'M0 18h9v-7h3v7h6v-9h3v9h8v-7h3v7h4v12H0z'],
  ['#a9b6cd', '#5f6d93', 'M0 26h36v3H0zM5 22h6v-4h4v4h7v-8h4v8h6v-4h4v7H5z'],
]

export function stageStory(chapter: number, stop: number) {
  const card = document.createElement('div')
  card.className = 'journey-story'
  const [sky, terrain, silhouette] = chapterLandscapes[chapter]
  card.style.setProperty('--story-sky', sky)
  card.innerHTML = `
    <div class="story-art" aria-hidden="true">
      <svg viewBox="0 0 36 32" shape-rendering="crispEdges" focusable="false" aria-hidden="true">
        <path fill-rule="evenodd" fill="${terrain}" d="${silhouette}"/>
        <path fill="#34454b" d="M0 28h36v4H0z"/>
        <svg class="story-kimono" x="15" y="2" width="19" height="19" viewBox="0 0 24 24">${chapterProps.kimono}</svg>
      </svg>
      <div class="story-character">${portrait(chapter === 0 ? 'hana' : 'cat')}</div>
    </div>
    <div class="story-text"></div>`
  const dialogue = card.querySelector('.story-text')!
  for (const line of journeyStory[chapter][stop]) {
    const { speaker, text } = localizedLine(line)
    const bubble = document.createElement('p')
    const name = document.createElement('b')
    name.className = 'speaker'
    name.textContent = speaker
    bubble.append(name, ' ' + text)
    dialogue.append(bubble)
  }
  return card
}
