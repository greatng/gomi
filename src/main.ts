import { feedbackText } from './localization/feedback-language'
import { language, localizeMarkup, saveLanguage, t } from './localization/i18n'
import { createInfiniteSession } from './modes/infinite-session'
import { pressOffline } from './game/events'
import { eventPanel } from './station/event-ui'
import { createShop } from './campaign/shop'
import './station/decor.css'
import { introduceCast, verdict } from './characters/cast'
import { drawWorld } from './campaign/world'
import { journey, stages } from './campaign/journey'
import { campaignMap } from './campaign/journey-ui'
import { createManual } from './collection/manual'
import { createLessons } from './station/lessons'
import { createToolbox } from './station/toolbox'
import { requiredTool } from './game/tools'
import { multiplayerEnabled } from './features'
import { districtSession, medals } from './modes/district'
import { labHint, labSigns } from './modes/lab'
import { makeIce, makeHandheld, makeCell, makeVial, makePod } from './render/models/district-models'
import { createRooms } from './community/rooms'
import { sound } from './audio/effects'
import { makeBento } from './render/models/bento'
import { makeBottle } from './render/models/bottle'
import { drawCalendar } from './station/calendar'
import { makeCarton, makeNews, makeBox, makeJar, makeIssho } from './render/models/recycling-models'
import { makeYogurt, makeOnigiri, makePudding } from './render/models/store-models'
import { collectibleDesign, collectibles, parcelDesign } from './collection/collectibles'
import { cabinetBrief } from './modes/cabinet-ui'
import { cabinetRules, cabinetShift } from './modes/cabinet'
import { makeCan } from './render/models/can'
import { everyday, hint, initial, levels, step, type Action, type Destination, type Piece } from './game/sorting'
import { wireInput } from './station/input'
import type { Model } from './render/model'
import { load, save } from './game/save'
import { createScene } from './render/scene'
import { createUI } from './station/ui'
import { createConveyor } from './station/conveyor'
import { localSession, type GameSession } from './game/session'
import { prompt, type Command, type Shift, type Transition } from './game/shift'
import { newSeed } from './game/arcade-save'
import './station/style.css'
import './station/arcade.css'
import './collection/rarity-aura.css'
import { createLeaderboard } from './community/leaderboard'
import { dailyChallenge, utcDay } from './modes/daily'
import { openShare } from './community/share-dialog'
import { progressCard, resultCard } from './community/share-model'
import { portrait } from './characters/portraits'
import { arcadeUI } from './station/arcade-ui'

const root = document.querySelector('main')!
localizeMarkup(root)
const languageResume = history.state?.gomiLanguageResume as Shift | undefined
if (languageResume) {
  const { gomiLanguageResume: _, ...otherState } = history.state
  history.replaceState(otherState, '')
}
const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
introduceCast(root)
const ui = createUI(root)
const statusPanel = arcadeUI(root)
let daily = dailyChallenge()
const updateLeaderboard = createLeaderboard(root, () => daily)
const trip = journey()
const shop = createShop(root, trip)
const showEvent = eventPanel(root, () => send({ type: 'protect' }))
root.insertAdjacentHTML(
  'beforeend',
  '<div class="lanterns" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>',
)
function inLab() {
  return arcade && (session === lab || session.snapshot.stage?.chapter === 7)
}
const lab = districtSession()
const signs = labSigns(root)
function district() {
  return session === lab ? 'lab' : session === daily.session ? 'daily' : undefined
}
function tell(text: string, tone = 'normal') {
  ui.tell(feedbackText(inLab() ? labHint(session.snapshot, text) : text), tone)
}
let session: GameSession = trip.session
let arcade = true
let welcome = true
let resumeInfinite = false
try {
  const lastMode = localStorage.getItem('gomi.mode')
  welcome = !lastMode || lastMode === 'arcade' || lastMode === 'midori'
  arcade = lastMode !== 'classic'
  if (lastMode === 'lab') session = lab
  if (lastMode === 'daily') session = daily.session
  resumeInfinite = lastMode === 'infinite'
} catch {}
const mode = root.querySelector<HTMLButtonElement>('#mode')!
const conveyor = createConveyor(
  root,
  (id) => send({ type: 'pick', id }),
  (slot) => send({ type: 'focus', slot }),
  (id) => send({ type: 'greet', id }),
)
let classicSeed = newSeed()
try {
  const key = 'gomi.classic.print'
  classicSeed = Number(localStorage.getItem(key) ?? classicSeed) >>> 0
  localStorage.setItem(key, String(classicSeed))
} catch {}
let classic = load()
let state = classic
let model: Model
let busy = false

const scene = createScene(canvas, () => {
  if (!model) return
  for (const piece of levels[state.level].pieces) {
    ui.position(piece, scene.point(model.anchors[piece]()))
  }
})

const tutor = createLessons(root)
function teachCrow() {
  if (arcade && session === trip.session) tutor.crow(session.snapshot)
}
tutor.dialog.addEventListener('close', teachCrow)
const toolbox = createToolbox(root, tell, () => busy)
const book = createManual(root, { unlocked: trip.unlocked, open: (index) => map.open(index) })
const infinite = createInfiniteSession(() => book.equipped, resumeInfinite && languageResume?.infinite ? languageResume : undefined)
if (resumeInfinite) session = infinite
let cabinet: GameSession | undefined
if (languageResume?.cabinet && !languageResume.infinite) {
  cabinet = localSession(languageResume, cabinetRules)
  session = cabinet
  watchSession(cabinet)
}
const briefing = cabinetBrief(root, book, (scenario, equipped) => {
  const active = cabinet?.snapshot
  if (!cabinet || active?.status !== 'running' ||
      active.cabinet?.scenario !== scenario || active.cabinet.equipped !== equipped) {
    cabinet?.dispose()
    cabinet = localSession(cabinetShift(newSeed(), equipped, active?.best ?? 0, scenario), cabinetRules)
    watchSession(cabinet)
  }
  switchMode('cabinet')
})
let huntReport = ''
let previousCampaignStatus = trip.session.snapshot.status
trip.session.subscribe(({ shift }) => {
  if (shift.status !== 'won') huntReport = ''
  else if (previousCampaignStatus !== 'won') {
    // A stage clear implies every parcel was sorted. Bank the final natural find first.
    const bench = shift.benches[shift.active]
    if (bench?.state.complete)
      book.collect(bench.state.level, parcelDesign(shift, bench.state.level, bench.id), shift.stage?.chapter === 7)
    huntReport = book.clear(shift)
  }
  previousCampaignStatus = shift.status
})
function teach() {
  const level = levels[state.level]
  if (arcade && (!session.snapshot.benches[session.snapshot.active] || session === rooms?.session)) return
  if (state.complete || report.open) return
  tutor.show(
    level.item,
    level.title,
    inLab() ? state.level : -1,
    !!state.preparation,
    arcade ? session.snapshot.upgrades : undefined,
  )
}
function loadLevel() {
  toolbox.reset()
  const { item } = levels[state.level]
  const models = {
    yogurt: makeYogurt,
    onigiri: makeOnigiri,
    pudding: makePudding,
    ice: makeIce,
    device: makeHandheld,
    can: makeCan,
    bottle: makeBottle,
    bento: makeBento,
    carton: makeCarton,
    news: makeNews,
    box: makeBox,
    jar: makeJar,
    issho: makeIssho,
    ...(inLab() ? { can: makeCell, bottle: makeVial, bento: makePod } : {}),
  }
  const shift = session.snapshot
  const parcel = shift.benches[shift.active]?.id ?? 0
  const design = arcade ? parcelDesign(shift, state.level, parcel) : collectibleDesign(item, classicSeed)
  canvas.dataset.rarity = inLab() ? '' : design.tier
  book.visit(state.level, design, inLab(), !arcade || !!shift.benches[shift.active])
  model = models[item](scene.render, design)
  if (!state.preparation) for (const piece of state.loose) model.detach?.(piece, 1)
  if (item === 'carton' && (state.preparation === 'cut' || state.preparation === 'flat'))
    model.detach?.('cut', 1)
  if (state.preparation === 'flat' || (item === 'carton' && !state.preparation && state.washed))
    model.detach?.(item, 1)
  for (const piece of state.sorted) model.sort(piece)
  if (item === 'bottle' && state.washed > 0) model.drain?.(true, 1)
  if (item !== 'bottle' && state.washed > 0) model.drain?.(false, 1)
  refreshUI()
  scene.setModel(model)
  drawCalendar(item)
  teach()
  teachCrow()
}

function refreshUI() {
  const shift = arcade ? session.snapshot : null
  root.dataset.district = inLab() ? 'lab' : district() ?? 'arcade'
  root.dataset.chapter = shift?.stage ? String(shift.stage.chapter) : ''
  root.dataset.activeBench = shift ? String(shift.active) : ''
  conveyor(shift)
  showEvent(shift)
  ui.update(state, shift)
  root.classList.toggle('decorated', !!shift?.upgrades?.includes('decor'))
  shop.refresh()
  if (session !== trip.session || !shift) root.querySelector<HTMLElement>('#coin-reward')!.hidden = true
  const openingReport = shift && !report.open && (shift.status === 'won' || shift.status === 'lost')
  statusPanel(shift, session === rooms?.session)
  if (openingReport) root.querySelector('#assessment')!.innerHTML = verdict(shift)
  signs(inLab(), shift)
  if (shift?.infinite) root.querySelector('#level')!.textContent = t('Lunchpocalypse')
  const scoredMode = district()
  if (scoredMode && shift?.stars) medals(scoredMode, shift.stars)
  if (session === rooms?.session) root.querySelector('#level')!.textContent = rooms.header()
  const isDaily = session === daily.session
  if (isDaily) root.querySelector('#level')!.textContent = t('Daily')
  if (shift?.cabinet) root.querySelector('#level')!.textContent =
    t(shift.cabinet.used ? '{mode} · {perk} used' : '{mode} · {perk} ready', {
      mode: t(shift.infinite ? 'Lunchpocalypse' : 'Perk Practice'),
      perk: t(collectibles[shift.cabinet.equipped].name.split(' ')[0]),
    })
  const hunt = root.querySelector<HTMLElement>('#hunt-reward')!
  hunt.hidden = !shift?.stage || !huntReport
  hunt.textContent = huntReport
  book.badge(!shift?.cabinet && !shift?.infinite)
  root.querySelector<HTMLButtonElement>('#retry')!.title = isDaily ? t('Retry for practice') : ''
  if (isDaily && shift && (shift.status === 'won' || shift.status === 'lost'))
    root.querySelector('#summary')!.textContent = daily.summary(shift)
  const stage = shift?.stage
  const restart = root.querySelector<HTMLButtonElement>('#restart-run')!
  restart.hidden = !shift || isDaily || session === rooms?.session
  restart.disabled = !shift?.started
  restart.title = stage ? t('Restart stage {number}', { number: stage.number }) : t('Restart this shift')
  const possible = root.querySelector<HTMLElement>('#possible-stars')!
  possible.hidden = !stage
  if (stage && shift) {
    const speed = shift.elapsed <= stage.par
    const precise = !shift.mistakes
    const stars = 1 + Number(speed) + Number(precise)
    possible.textContent = t('★ {stars} max', { stars })
    possible.title =
      [!speed ? t('Time target missed') : '', !precise ? t('Mistake made') : ''].filter(Boolean).join(' · ') ||
      t('All 3 stars possible')
    restart.classList.toggle('missed-star', stars < 3)
  } else restart.classList.remove('missed-star')
  root.querySelector<HTMLElement>('#fresh')!.hidden = !stage
  if (stage && shift) {
    const won = shift.status === 'won'
    const cleared = won && stage.index === stages.length - 1
    root.querySelector('#level')!.textContent =
      stage.number +
      (stage.chapter === 7 ? t(' · Pulse {seconds}s', { seconds: 20 - (shift.elapsed % 20) }) : '') +
      (stage.streak ? t(' · {peak}/{target} combo', { peak: shift.peak ?? 0, target: stage.streak }) : '')
    if (stage.finale)
      root.querySelector('#lives')!.textContent = '♥'.repeat(Math.max(0, 3 - (shift.mistakes ?? 0)))
    else root.querySelector('#lives')!.textContent = '♥'
    root.querySelector('#fresh')!.textContent = t(won && !cleared ? 'Next stage' : 'Map')
    if (won || shift.status === 'lost') {
      root.querySelector('#result')!.textContent = t(cleared
        ? 'Journey complete!'
        : won
          ? 'Stage cleared!'
          : shift.lost
            ? 'Missed delivery'
            : (shift.mistakes ?? 0) > 2 && stage.finale
              ? 'Too many mistakes'
              : shift.done === shift.total
                ? 'Combo target missed'
                : 'Time’s up!')
      root.querySelector('#summary')!.textContent =
        t('{number} · {stage} · {done}/{total} sorted', {
          number: stage.number, stage: t(stage.name), done: shift.done, total: shift.total,
        })
      root.querySelector('#goal')!.textContent =
        t('{elapsed}s / {par}s · {mistakes} mistakes · Best combo {peak}', {
          elapsed: shift.elapsed, par: stage.par, mistakes: shift.mistakes ?? 0, peak: shift.peak ?? 0,
        }) +
        (stage.streak ? ' / ' + stage.streak : '')
    }
  }
  if (!shift) root.querySelector('#drain-target .placard span:last-child')!.textContent = t('SINK')
  root.classList.toggle('sink-running', !!shift?.sink)
  const washing = shift?.sink && shift.sink.slot === shift.active
  root.classList.toggle('rinsing', !!washing)
  const tool = requiredTool(state, levels[state.level].pieces[0])
  toolbox.update(!!tool, tool, !!shift && pressOffline(shift))
  canvas.style.visibility = shift && (!shift.benches[shift.active] || state.complete) ? 'hidden' : ''
}

function showBench() {
  const s = session.snapshot
  state = arcade ? (s.benches[s.active]?.state ?? initial(0, s.best, s.score, s.combo)) : classic
  mode.textContent = t(session === rooms?.session ? 'Room' : 'Menu')
  mode.setAttribute('aria-label', t(session === rooms?.session ? 'Room and scores' : 'Choose a shift'))
  loadLevel()
  tell(arcade ? prompt(s) : hint(state))
}

function send(command: Command) {
  if (arcade && !busy) session.dispatch(command)
}

// Keep animation promises outside the simulation. A drag waits for detachment before dropping.
let ticking = false
let presentation: Promise<boolean> = Promise.resolve(false)
function receive({ shift, effect, message, target }: Transition) {
  const bench = shift.benches[shift.active]
  if (effect === 'sort' && bench?.state.complete) {
    if (book.collect(bench.state.level, parcelDesign(shift, bench.state.level, bench.id), inLab()))
      message = 'New print collected! ' + message
  }
  if (ticking) {
    const previousPrep = state.preparation
    state = bench?.state ?? initial(0, shift.best, shift.score, shift.combo)
    if (effect === 'rinse' && target && shift.benches[shift.active]?.state.washed) model.drain?.(false, 1)
    const prepared = previousPrep !== state.preparation && state.preparation !== 'raw'
    if (prepared && state.preparation) {
      const item = levels[state.level].item
      if (item === 'carton') model.detach?.('cut', 1)
      if (state.preparation === 'flat') model.detach?.(item, 1)
      tell(prompt(shift))
    }
    if (effect === 'rinse' || prepared) scene.render()
    refreshUI()
    teachCrow()
    if (effect === 'rinse') sound('done')
    if (message.startsWith('Pulse') || effect === 'rinse' || effect === 'overflow' || effect === 'finish' || effect === 'greet')
      tell(message)
    if (effect === 'tick' && shift.sink?.slot === shift.active && !message.startsWith('Pulse'))
      tell(prompt(shift))
    return
  }
  if (effect === 'greet') {
    sound('click')
    refreshUI()
    tell(message, 'good')
    return
  }
  if (effect === 'delivery') {
    conveyor(shift)
    return
  }
  if (effect === 'blocked') {
    presentation = Promise.resolve(false)
    refreshUI()
    tell(message, 'wrong')
    return
  }
  if (effect === 'start') {
    showBench()
    return
  }
  const active = shift.benches[shift.active]!
  presentation = present(active.state, effect, message, target)
}
function watchSession(game: GameSession) {
  game.subscribe((t) => {
    if (session === game) receive(t)
  })
}
for (const game of [daily.session, lab, trip.session, infinite]) watchSession(game)

async function dispatch(action: Action) {
  if (busy) return false
  if (arcade) {
    const s = session.snapshot
    const bench = s.benches[s.active]
    if (action.type === 'replay') {
      send({ type: 'restart', seed: newSeed() })
      return true
    }
    if (action.type === 'next' || !bench || bench.state.complete) return false
    if (action.type === 'select') action = { ...action, tool: toolbox.take() }
    const command: Command = { type: 'move', id: bench.id, action }
    if (session === rooms?.session) {
      if (!(await rooms.move(command))) return false
    } else send(command)
    return presentation
  }
  const { state: updated, effect, message } = step(state, action)
  if (updated.level === 0 && state.level === everyday.length - 1) {
    classicSeed = newSeed()
    try {
      localStorage.setItem('gomi.classic.print', String(classicSeed))
    } catch {}
  }
  if (effect === 'sort' && updated.complete) book.collect(updated.level, collectibleDesign(levels[updated.level].item, classicSeed), false)
  classic = updated
  save(classic)
  return present(updated, effect, message, action.type === 'drop' ? action.target : undefined)
}

async function present(
  updated: typeof state,
  effect: Transition['effect'],
  message: string,
  target?: Destination,
) {
  const previous = state
  const wasKeyboard =
    root.matches(':focus-within') && Boolean(document.activeElement?.matches(':focus-visible'))
  state = updated

  switch (effect) {
    case 'start':
      loadLevel()
      if (wasKeyboard) ui.focusFirst()
      break
    case 'press':
    case 'cut':
      busy = true
      sound(effect)
      await scene.animate(effect === 'cut' ? 330 : 440, (p) => model.detach?.(effect, p))
      if (effect === 'cut' && updated.preparation === 'flat') {
        model.detach?.('carton', 1)
        scene.render()
      }
      busy = false
      break
    case 'detach':
      if (updated.selected) {
        const piece = updated.selected
        busy = true
        sound(piece === 'cap' ? 'click' : 'peel')
        await scene.animate(300, (p) => model.detach?.(piece, p))
        busy = false
      }
      break
    case 'rinse-start':
      sound('water')
      break
    case 'pour':
    case 'rinse': {
      busy = true
      sound('water')
      const outlet = model.anchors.outlet
      const rest = model.object.position.clone()
      await scene.animate(effect === 'pour' ? 1120 : 660, (p) => {
        if (effect === 'pour' && outlet && model.pour && !inLab()) {
          model.object.position.copy(rest)
          model.pour(p)
          const approach = Math.min(1, p / 0.24, (1 - p) / 0.26)
          const eased = approach * approach * (3 - 2 * approach)
          scene.alignOpening(model.object, outlet(), ui.sinkPoint(), eased)
          ui.flow('pour', scene.point(outlet()), p)
        } else {
          model.drain?.(effect === 'pour', p)
          if (levels[state.level].item === 'carton' && !state.preparation) model.detach?.('carton', p)
          if (outlet && !inLab()) ui.flow(effect, scene.point(outlet()), p)
        }
      })
      busy = false
      break
    }
    case 'sort':
      if (previous.selected && target) {
        ui.flyTo(previous.selected, target)
        model.sort(previous.selected)
        if (state.complete && !inLab() && levels[state.level].item === 'can') {
          const rarity = canvas.dataset.rarity
          if (rarity && rarity !== 'Normal') {
            const sparkle = document.createElement('span')
            sparkle.className = 'collectible-toss'
            sparkle.dataset.rarity = rarity
            sparkle.setAttribute('aria-hidden', 'true')
            sparkle.textContent = rarity === 'Legendary' ? '❀ · ❀' : rarity === 'Epic' ? '✦ ✧ ✦' : '○ ◌ ○'
            root.querySelector('#' + target + '-target')?.append(sparkle)
            setTimeout(() => sparkle.remove(), 650)
          }
        }
        scene.render()
        sound(state.complete ? 'done' : 'drop')
      }
      break
    case 'wrong':
      if (target) ui.shake(target)
      break
  }

  refreshUI()
  tell(message, effect === 'wrong' ? 'wrong' : ['sort', 'pour', 'rinse'].includes(effect) ? 'good' : 'normal')
  if (wasKeyboard && effect === 'sort') {
    if (state.complete && arcade && ui.replay.hidden)
      root.querySelector<HTMLButtonElement>('[data-pick], [data-bench][aria-pressed=false]')?.focus()
    else if (state.complete) (ui.next.hidden ? ui.replay : ui.next).focus()
    else ui.focusFirst()
  }
  return effect !== 'wrong'
}

wireInput(root, {
  select(piece) {
    void dispatch({ type: 'select', piece })
  },
  drop(target) {
    void dispatch({ type: 'drop', target })
  },
  async drag(piece: Piece, target: Destination) {
    if ((await dispatch({ type: 'select', piece })) && state.selected === piece) {
      await dispatch({ type: 'drop', target })
    }
  },
  missed() {
    ui.tell('Drop the piece over a destination.')
  },
  blocked() {
    return busy
  },
})
// Touch can lose its compatibility click after a captured drag.
ui.next.addEventListener('pointerup', (event) => {
  if (event.pointerType === 'touch' && document.elementFromPoint(event.clientX, event.clientY) === ui.next)
    void dispatch({ type: 'next' })
})
ui.next.addEventListener('click', () => {
  if (ui.next.hidden) return
  void dispatch({ type: 'next' })
})
ui.replay.addEventListener('click', () => {
  void dispatch({ type: 'replay' })
})

const menu = root.querySelector<HTMLDialogElement>('#menu')!
const report = root.querySelector<HTMLDialogElement>('#report')!
const theme = root.querySelector<HTMLButtonElement>('#theme')!
const languageSelect = root.querySelector<HTMLSelectElement>('#language')!
const languageStatus = root.querySelector('#language-status')!
languageSelect.value = language
languageSelect.onchange = () => {
  const value = languageSelect.value
  if ((value !== 'th' && value !== 'en') || value === language) return
  if (!saveLanguage(value)) {
    languageSelect.value = language
    languageStatus.textContent = t('Language could not be saved on this device.')
    return
  }
  if (session === infinite || session === cabinet)
    history.replaceState({ ...history.state, gomiLanguageResume: session.snapshot }, '')
  location.reload()
}

const map = campaignMap(root, trip, (index) => {
  menu.close()
  report.close()
  trip.play(index)
  switchMode('campaign')
})
root.querySelector<HTMLElement>('#campaign')!.onclick = () => map.open()
function updatePass() {
  const loadout = infinite.snapshot.status === 'running' ? infinite.snapshot.cabinet?.equipped : book.equipped
  root.querySelector('#infinite-equipped')!.textContent = loadout
    ? t('Endless waves · {collectible}', { collectible: t(collectibles[loadout].name) })
    : t('Endless waves · Local best')
  root.querySelector('#cabinet-equipped')!.textContent = book.equipped
    ? t('{collectible} equipped', { collectible: t(collectibles[book.equipped].name) })
    : t('Try collectible perks · Equip one in Inventory')
  map.label()
  let stars = 0
  for (const key of ['lab', 'daily']) {
    const stamp = medals(key)
    root.querySelector('#' + key + ' .medals')!.textContent = stamp
    stars += stamp.split('★').length - 1
  }
  // Keep stars earned in retired modes valid for the night lights unlock.
  const retiredStars = (medals('midori') + medals('arcade')).split('★').length - 1
  theme.disabled = stars + retiredStars < 3
  let night = false
  try {
    night = localStorage.getItem('gomi.night') === 'yes'
  } catch {}
  root.classList.toggle('night', !theme.disabled && night)
  theme.textContent =
    stars +
    '/6 ★ · ' +
    t(theme.disabled ? 'Night lights unlock at 3' : night ? 'Turn off night lights' : 'Turn on night lights')
}
theme.onclick = () => {
  try {
    localStorage.setItem('gomi.night', root.classList.contains('night') ? 'no' : 'yes')
  } catch {}
  updatePass()
}
updatePass()
function switchMode(name: string) {
  if (name === 'infinite' && infinite.snapshot.status !== 'running' &&
      infinite.snapshot.cabinet?.equipped !== book.equipped)
    infinite.dispatch({ type: 'restart', seed: newSeed() })
  if (name === 'daily') refreshDaily()
  menu.classList.remove('welcome')
  welcome = false
  menu.close()
  report.close()
  arcade = name !== 'classic'
  session =
    name === 'infinite'
      ? infinite
      : name === 'cabinet' && cabinet
      ? cabinet
      : name === 'lab'
        ? lab
        : name === 'daily'
          ? daily.session
          : trip.session
  try {
    localStorage.setItem('gomi.mode', name)
  } catch {}
  showBench()
}
root.querySelector<HTMLButtonElement>('#friends')!.hidden = !multiplayerEnabled
const rooms = multiplayerEnabled
  ? createRooms(
      (remote) => {
        report.close()
        arcade = true
        session = remote
        showBench()
      },
      () => switchMode('campaign'),
      (message) => tell(message, 'wrong'),
    )
  : null
rooms?.session.subscribe((t) => {
  if (session !== rooms?.session) return
  ticking = ['tick', 'delivery', 'rinse', 'overflow', 'finish'].includes(t.effect)
  try {
    receive(t)
  } finally {
    ticking = false
  }
})
const resumeButton = root.querySelector<HTMLButtonElement>('#resume')!
const menuNewShift = root.querySelector<HTMLButtonElement>('#menu-new-shift')!
function openModeMenu() {
  if (busy) return
  if (session === rooms?.session) {
    rooms.open()
    return
  }
  refreshDaily()
  updatePass()
  book.updateCount()
  resumeButton.textContent = t(report.open ? 'Back to results' : 'Back to work')
  menuNewShift.hidden = !report.open || session === daily.session || session === trip.session || session === cabinet
  menu.querySelectorAll('details').forEach((section) => { section.open = false })
  menu.showModal()
}
mode.onclick = openModeMenu
root.querySelector<HTMLButtonElement>('#report-menu')!.onclick = openModeMenu
menuNewShift.onclick = () => {
  menu.close()
  send({ type: 'restart', seed: newSeed() })
}
const dayLabel = root.querySelector<HTMLElement>('#day')!
dayLabel.textContent = daily.date + ' · UTC'
function refreshDaily() {
  const date = utcDay()
  if (date === daily.date) return false
  const playing = session === daily.session
  if (playing && (busy || tutor.dialog.open || document.querySelector('#share-dialog[open]'))) return false
  daily.session.dispose()
  daily = dailyChallenge(date)
  watchSession(daily.session)
  dayLabel.textContent = daily.date + ' · UTC'
  updateLeaderboard()
  if (playing) {
    session = daily.session
    report.close()
    showBench()
    if (session.snapshot.status === 'ready') tell('A new UTC Daily Challenge is ready!')
  }
  return playing
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshDaily()
})
window.addEventListener('pageshow', refreshDaily)
window.addEventListener('focus', refreshDaily)
for (const key of ['classic', 'daily', 'lab', 'infinite'])
  root.querySelector<HTMLElement>('#' + key)!.onclick = () => switchMode(key)
root.querySelector<HTMLElement>('#cabinet')!.onclick = () => briefing.open()
root.querySelector<HTMLElement>('#guide')!.onclick = () => {
  menu.close()
  book.open()
}
root.querySelector<HTMLElement>('#resume')!.onclick = () => menu.close()
menu.addEventListener('cancel', (event) => {
  if (welcome) event.preventDefault()
})
menu.addEventListener('close', () => {
  if (!welcome) {
    root.querySelector<HTMLElement>('#resume')!.hidden = false
    root.querySelector<HTMLElement>('#guide')!.hidden = false
  }
})
root.querySelector<HTMLElement>('#share')!.onclick = () => {
  const shift = session.snapshot
  const title = session === daily.session ? t('Daily {date}', { date: daily.date }) :
    t(shift.cabinet ? 'Perk Practice' : session === lab ? 'District 13' : 'Shift')
  openShare(resultCard(shift, title, [portrait('cat'), portrait('crow'), portrait('robot')]))
}
root.querySelector<HTMLElement>('#share-progress')!.onclick = () =>
  openShare(
    progressCard(trip.records, [
      portrait('cat'),
      portrait('granny'),
      portrait('tanuki'),
      portrait('crow'),
      portrait('robot'),
    ]),
  )
if (welcome) {
  menu.classList.add('welcome')
  drawWorld(menu.querySelector('canvas')!, -1)
  root.querySelector<HTMLElement>('#resume')!.hidden = true
  root.querySelector<HTMLElement>('#guide')!.hidden = true
  menu.showModal()
} else showBench()
rooms?.resume()
const clock = setInterval(() => {
  if (refreshDaily()) return
  if (
    session !== rooms?.session &&
    !menu.open &&
    !map.dialog.open &&
    !map.cutscene.open &&
    !briefing.dialog.open &&
    !book.dialog.open &&
    !tutor.dialog.open &&
    !root.querySelector<HTMLDialogElement>('#lobby')!.open &&
    !document.hidden &&
    arcade &&
    session.snapshot.status === 'running'
  ) {
    ticking = true
    try {
      session.dispatch({ type: 'tick', seconds: 1 })
    } finally {
      ticking = false
    }
  }
}, 1000)
root.querySelector('#restart-run')!.addEventListener('click', () => {
  if (!arcade || busy || session === daily.session || session === rooms?.session) return
  send({ type: 'retry' })
})
root.querySelector('#retry')!.addEventListener('click', () => send({ type: 'retry' }))
root.querySelector('#fresh')!.addEventListener('click', () => {
  if (session !== trip.session) return
  const { stage, status } = session.snapshot
  if (stage) map.open(stage.index + Number(status === 'won' && stage.index < stages.length - 1))
})
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) {
    clearInterval(clock)
    session.dispose()
  }
})
