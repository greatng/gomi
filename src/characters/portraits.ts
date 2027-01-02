export type Character = 'cat' | 'hana' | 'granny' | 'crow' | 'robot' | 'tanuki'

const portraits: Record<Character, string> = {
  cat: `
    <path fill="#252735" d="M4 3h4v2h2v1h5V5h2V3h4v8h1v7h-2v2h-3v3H7v-3H4v-2H2v-7h2z"/>
    <path fill="#fff0c9" d="M5 5h2v2h2v1h7V7h2V5h2v7h1v5h-2v2H5v-2H3v-5h2z"/>
    <path fill="#ec924e" d="M5 5h2v2h2v1h2v3H9v2H3v-1h2z"/>
    <path fill="#574758" d="M18 5h2v7h1v2h-5v-2h-2V8h2V7h2z"/>
    <path fill="#ffd2ab" d="M6 6h1v3H6zM18 6h1v3h-1z"/>
    <path fill="#252735" d="M6 12h2v3H6zM16 12h2v3h-2zM11 14h2v1h-2zM11 16h2v1h-2z"/>
    <path fill="#ef9e91" d="M4 15h3v1H4zM17 15h3v1h-3z"/>
    <path fill="#29a78e" d="M6 18h12v2h-2v2H8v-2H6z"/>
    <path fill="#f6cd61" d="M11 19h3v2h-3z"/>
    <path fill="#138075" d="M8 8h2V5h6v1h2v3H8z"/>
    <path fill="#5ed3aa" d="M11 6h4v1h-4z"/>
  `,
  hana: `
    <path fill="#2b263b" d="M8 2h8v2h3v2h2v4h1v8h-3v2h2v3H3v-3h2v-2H2v-8h1V6h2V4h3z"/>
    <path fill="#49314d" d="M8 3h8v2h3v3h1v8h-3v2H7v-2H4V8h2V5h2z"/>
    <path fill="#683e58" d="M8 4h8v1h-5v1H8v1H6V6h2zM5 13h2v4H5z"/>
    <path fill="#f2bf99" d="M7 9h3V8h4v1h3v4h1v3h-2v2H8v-2H6v-3h1z"/>
    <path fill="#2b263b" d="M8 11h2v2H8zM14 11h2v2h-2zM11 15h2v1h-2z"/>
    <path fill="#e78b84" d="M7 14h2v1H7zM15 14h2v1h-2z"/>
    <path fill="#47698a" d="M7 18h10v2h3v2H4v-2h3z"/>
    <path fill="#a8c7bb" d="M7 19h2v1h2v1h2v-1h2v-1h2v1h-2v2H9v-2H7z"/>
    <path fill="#d96483" d="M17 3h2v2h2v2h-2v2h-2V7h-2V5h2z"/>
    <path fill="#ffb5bd" d="M17 3h2v2h2v1h-3v2h-1V6h-2V5h2z"/>
    <path fill="#ffe0a2" d="M17 5h2v2h-2z"/>
  `,
  granny: `
    <path fill="#332b40" d="M10 2h5v2h2v2h2v2h1v8h-2v3h2v4H4v-4h2v-3H4V8h2V6h2V4h2z"/>
    <path fill="#b4b1c9" d="M10 3h5v2h-5zM8 6h9v2h2v7H5V9h1V7h2z"/>
    <path fill="#f1e9e6" d="M10 3h3v1h-3zM8 7h7v1H9v1H7v2H6V9h2zM16 8h1v1h-1z"/>
    <path fill="#f3ba92" d="M9 9h7v1h1v2h2v3h-2v2h-2v2H9v-2H7v-2H5v-3h2v-2h2z"/>
    <path fill="#754454" d="M6 12h5v1h2v-1h5v3h-5v-1h-2v1H6z"/>
    <path fill="#fff1ce" d="M7 13h3v1H7zM14 13h3v1h-3z"/>
    <path fill="#332b40" d="M9 13h1v1H9zM14 13h1v1h-1zM11 16h2v1h-2z"/>
    <path fill="#d78b85" d="M7 15h2v1H7zM15 15h2v1h-2z"/>
    <path fill="#a64c70" d="M6 20h2v-2h2v1h4v-1h2v2h2v2H6z"/>
    <path fill="#f5dc96" d="M8 19h1v3H8zM15 19h1v3h-1zM11 21h2v1h-2z"/>
  `,
  crow: `
    <path fill="#232238" d="M8 3h3v2h2V4h2v2h3v2h2v4h2v2h1v3h-5v2h-2v4H4v-2H2v-4h2v-2h1V8h2V5h1z"/>
    <path fill="#434568" d="M9 5h1v2h5v1h3v2h1v5h-2v2h-3v3H5v-2h1v-3h1V9h2z"/>
    <path fill="#626389" d="M9 8h6v1h-5v2H8V9h1z"/>
    <path fill="#343550" d="M6 15h5v1h2v2h-2v2H8v1H4v-3h2z"/>
    <path fill="#76759a" d="M6 18h4v1H8v1H5v-1h1z"/>
    <path fill="#fff2c9" d="M13 10h5v4h-5z"/>
    <path fill="#262538" d="M16 11h2v3h-2zM13 10h2v1h-2z"/>
    <path fill="#fac35f" d="M17 13h4v1h1v2h-5z"/>
    <path fill="#da8850" d="M18 15h4v1h-4z"/>
    <path fill="#a691b6" d="M15 15h1v1h-1z"/>
  `,
  robot: `
    <path fill="#222f44" d="M10 1h4v4h-1v2h6v2h2v3h2v5h-2v3h-4v3H7v-3H3v-3H1v-5h2V9h2V7h6V5h-1z"/>
    <path fill="#fbaf52" d="M11 2h2v2h-2z"/>
    <path fill="#76c5cf" d="M6 8h12v2h2v8h-3v2H7v-2H4v-8h2z"/>
    <path fill="#b5f4e4" d="M6 9h12v1H6zM5 10h1v6H5z"/>
    <path fill="#4a819a" d="M18 10h2v8h-3v2H7v-2h11z"/>
    <path fill="#475873" d="M2 13h2v3H2zM20 13h2v3h-2zM8 20h8v2H8z"/>
    <path fill="#26344b" d="M7 11h10v1h1v4h-1v1H7v-1H6v-4h1z"/>
    <path fill="#a8f5b5" d="M8 13h2v2H8zM14 13h2v2h-2zM11 15h2v1h-2z"/>
    <path fill="#ffcb68" d="M9 18h2v1H9z"/>
    <path fill="#e88b8e" d="M13 18h2v1h-2z"/>
  `,
  tanuki: `
    <path fill="#342832" d="M3 4h5v2h4V4h2V2h6v4h-2v1h3v2h1v8h-2v2h-2v4H6v-4H4v-2H2V6h1z"/>
    <path fill="#b67951" d="M4 5h3v2h10V5h3v4h1v7h-2v2h-2v4H7v-4H5v-2H3V7h1z"/>
    <path fill="#e6ac79" d="M4 6h3v2H5v1H4zM18 6h1v3h-1zM8 8h8v2h2v1h2v5h-2v2H6v-2H4v-4h2v-2h2z"/>
    <path fill="#594035" d="M5 11h4v1h2v3H9v1H6v-1H4v-3h1zM15 11h4v1h1v3h-2v1h-3v-1h-2v-3h2z"/>
    <path fill="#fff0c9" d="M7 12h2v2H7zM15 12h2v2h-2zM9 15h6v1h1v2H8v-2h1zM9 19h6v3H9z"/>
    <path fill="#342832" d="M8 12h1v2H8zM15 12h1v2h-1zM11 15h2v1h-2zM11 17h2v1h-2z"/>
    <path fill="#39845e" d="M10 8h2V5h2V3h5v3h-2v2h-4v1h-3z"/>
    <path fill="#8dcc70" d="M13 5h2V4h3v1h-2v1h-2v1h-1z"/>
  `,
}

export function portrait(id: Character): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" data-character="${id}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${portraits[id]}</svg>`
}
