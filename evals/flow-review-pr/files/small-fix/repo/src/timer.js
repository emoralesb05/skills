import { formatDuration } from './format-duration.js'

export const label = (timer) => formatDuration(timer.remaining)
