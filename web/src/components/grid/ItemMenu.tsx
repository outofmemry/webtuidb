import type { MenuItem } from '../../utils/contextmenu'
import { TabMenu } from '../shell/TabMenu'

export type Entry = MenuItem & { disabled?: boolean }

// ItemMenu is the context menu of the grid, results and column headers (items come from meta.menus).
// It is the shared TabMenu, so a long list folds into submenus the same way and the keys work the same way.
export function ItemMenu({ x, y, items, label, onPick, onClose }: { x: number; y: number; items: Entry[]; label: string; onPick: (it: Entry) => void; onClose: () => void }) {
  return <TabMenu x={x} y={y} label={label} onClose={onClose} items={items.map((it): [string, () => void, string?] => [it.label, () => onPick(it), it.disabled ? it.why || 'Only in the terminal UI' : undefined])} />
}
