import { isThai, t } from './i18n'

const washable: Record<string, string> = {
  can: 'กระป๋อง',
  bottle: 'ขวด',
  tray: 'ถาด',
  carton: 'กล่องเครื่องดื่ม',
  jar: 'โหลแก้ว',
  '1.8 L bottle': 'ขวด 1.8 ลิตร',
  cup: 'ถ้วย',
  pot: 'ถ้วย',
  'ice cup': 'ถ้วยน้ำแข็ง',
}

export function feedbackText(message: string): string {
  if (!isThai) return message
  const rinse = message.match(/^Rinse the (.+) at the sink\.$/)
  if (rinse) return t('Rinse the {piece} at the sink.', { piece: washable[rinse[1]] ?? rinse[1] })
  const finish = message.match(/^Shift complete! (\d+) pts$/)
  if (finish) return t('Shift complete! {points} pts', { points: finish[1] })
  const bench = message.match(/^(Tap bench |Tap a belt item to load bench |Rinse finished on Bench )([ABC])(.*)$/)
  if (bench) return t(bench[1] + '{bench}' + bench[3], { bench: bench[2] })
  const combo = 'Makunouchi saved your combo. '
  if (message.startsWith(combo))
    return t('Makunouchi saved your combo. {message}', { message: feedbackText(message.slice(combo.length)) })
  return t(message)
}
