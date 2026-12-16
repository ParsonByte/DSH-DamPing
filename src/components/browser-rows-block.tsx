import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from 'react'
import type { SurfaceWindow } from '../hook/use-row-window'

export function rowsBlock(
  keys: readonly string[],
  onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void,
  rowsEl: (el: HTMLDivElement | null) => void,
  scope: SurfaceWindow,
  renderRow: (key: string, index: number) => ReactElement,
): ReactElement {
  return (
    <div className="damping-context-br-rows" ref={rowsEl} onKeyDown={onKeyDown}>
      {scope.topPad > 0 ? <div className="damping-context-row-pad" style={{ height: scope.topPad }} aria-hidden="true" /> : null}
      {keys.slice(scope.from, scope.to + 1).map((key, offset) => renderRow(key, scope.from + offset))}
      {scope.bottomPad > 0 ? <div className="damping-context-row-pad" style={{ height: scope.bottomPad }} aria-hidden="true" /> : null}
    </div>
  )
}
