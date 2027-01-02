import type { ChapterActor } from './chapter-staging'

type Prop = 'cans' | 'frame' | 'paper' | 'stand' | 'lamp' | 'glow' | 'egg'
type Motion = 'blossoms' | 'street' | 'paper' | 'shelves' | 'train' | 'fireworks' | 'press' | 'pulse'
type Shot = readonly [prop: Prop, line: string, guest?: ChapterActor]
type Opening = readonly [motion: Motion, host: ChapterActor, Shot, Shot, Shot]

export const chapterScenes: readonly Opening[] = [
  ['blossoms', 'hana',
    ['cans', 'Hana: The parade starts soon. Those cans have formed a rival parade on the shrine steps.'],
    ['frame', 'Hana: Here’s our lantern. The paper shade has resigned without notice.'],
    ['frame', 'Gomi-chan: I’ll clear the steps. Please tell the cans their permit has been revoked.']],
  ['street', 'ken',
    ['frame', 'Ken: Welcome to the konbini. The lantern can wait beside the register. It looks employable.'],
    ['cans', 'Karasu: I paid for breakfast with a button. I’m still waiting for my change.', 'crow'],
    ['paper', 'Ken: Try the school paper club for a shade. They once made one for a very small principal.']],
  ['paper', 'aoi',
    ['frame', 'Aoi: The paper club can make a shade. We just need to locate the table.'],
    ['paper', 'Aoi: It’s under the milk cartons. We’ve been calling that end of the room Dairy Mountain.'],
    ['stand', 'Gomi-chan: A new shade, then a stand. Finally, a group project with a job for everyone.']],
  ['shelves', 'miki',
    ['paper', 'Miki: A lovely lantern. Please keep it out of the discount aisle. Someone will buy it.'],
    ['stand', 'Miki: The stand is behind the jam. The jam sale got a little out of hand.'],
    ['lamp', 'Tanuki: I bought twelve jars. I live alone. Don’t ask me about the lamp.', 'tanuki']],
  ['train', 'ren',
    ['stand', 'Ren: Your lantern may ride the train. It may not put its stand on the seat.'],
    ['lamp', 'Ren: Lost property is sending a spare lamp. It was filed between a tuba and one sock.'],
    ['frame', 'Gomi-chan: Platform Four, then. I hope the sock has a connecting service.']],
  ['fireworks', 'yui',
    ['lamp', 'Yui: The lamp’s contact is cracked. I gave it a stern look and it still won’t work.'],
    ['frame', 'Yui: I hung it by the stall for the factory crew. People keep ordering it.'],
    ['glow', 'Tanuki: One lantern, extra syrup. Put it on my tab.', 'tanuki']],
  ['press', 'tetsu',
    ['frame', 'Tetsu: We can fix the lantern. First, we need to find our workbench under the returns.'],
    ['lamp', 'Robot: I found it. I also found my lunch from Tuesday. They are touching.', 'robot'],
    ['glow', 'Tetsu: Clear a space for the spare contact. The sandwich is legally a separate matter.']],
  ['pulse', 'sora',
    ['glow', 'Dr. Sora: Ah, the lantern. The lab lights keep taking unscheduled breaks.'],
    ['egg', 'Dr. Sora: Something in this egg just knocked. That’s either science or a delivery.'],
    ['glow', 'Robot: I’ll check the stabilizers. Please do not sign for the egg.', 'robot']],
]

export const chapterProps: Record<Prop, string> = {
  cans: '<path fill="#26394b" d="M4 7h7v12H4zM12 10h8v11h-8z"/><path fill="#83b9c5" d="M5 8h5v10H5z"/><path fill="#de816e" d="M13 11h6v9h-6z"/><path fill="#fff1bf" d="M5 8h5v2H5zM13 11h6v2h-6z"/>',
  frame: '<path fill="none" stroke="#342a41" stroke-width="2" d="M10 3h4m-2 0v3M8 7h8l3 3v8l-3 3H8l-3-3v-8zm4 0v14m-7-7h14"/>',
  paper: '<path fill="#28394a" d="M5 4h10l5 5v11H5z"/><path fill="#fff2ba" d="M7 6h7v4h4v8H7z"/><path fill="#cf7f68" d="M9 11h7v1H9zm0 3h7v1H9z"/>',
  stand: '<path fill="#26394b" d="M8 4h8v12h2v3h3v3H3v-3h3v-3h2z"/><path fill="#c28460" d="M9 5h6v12h2v3H7v-3h2z"/><path fill="#f5ca81" d="M8 19h8v1H8z"/>',
  lamp: '<path fill="#26394b" d="M8 4h8v2h2v7h-2v3h-1v4H9v-4H8v-3H6V6h2z"/><path fill="#ffe7ab" d="M9 5h6v2h2v5h-2v3H9v-3H7V7h2z"/><path fill="#82a3b0" d="M10 16h4v3h-4z"/>',
  glow: '<path fill="#ffeab2" opacity=".42" d="M4 4h16v3h3v13h-3v3H4v-3H1V7h3z"/><path fill="#362c43" d="M9 3h6v3h3v3h2v9h-3v3H7v-3H4V9h2V6h3z"/><path fill="#ffcc68" d="M8 7h8v3h2v7h-3v2H9v-2H6v-7h2z"/><path fill="#ed8659" d="M6 13h12v2H6z"/>',
  egg: '<path fill="#26394b" d="M10 3h4v2h3v3h2v5h2v6h-3v3H6v-3H3v-6h2V8h2V5h3z"/><path fill="#b8e2b2" d="M10 5h4v2h3v4h2v7h-2v2H7v-2H5v-7h2V7h3z"/><path fill="#49697b" d="M9 11h6v1h-2v2h2v1h-4v2h-1v-3h2v-2H9z"/>',
}
