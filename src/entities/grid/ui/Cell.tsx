import type { GridCell } from '../types'
import cssModule from './Cell.module.css'

export const Cell: FC<{ cell: GridCell }> = () => (
  <div className={cssModule.container}>
    <div className={cssModule.content} />
  </div>
)
