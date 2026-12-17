import { JSX, MouseEventHandler } from 'react'
import { ButtonSize } from './constants'

export type ButtonBaseProps = {
  size?: `${ButtonSize}`
  className?: Partial<{
    container: string
    content: string
    underlayer: string
  }>
  onClick?: MouseEventHandler
} & (
  | {
      label: string
      icon?: {
        left?: JSX.Element
        center?: never
        right?: JSX.Element
      }
    }
  | ({
      label?: never
    } & (
      | {
          icon: {
            left?: never
            center?: JSX.Element
            right?: never
          }
        }
      | {
          icon: {
            left?: JSX.Element
            center?: never
            right?: JSX.Element
          }
        }
    ))
)
