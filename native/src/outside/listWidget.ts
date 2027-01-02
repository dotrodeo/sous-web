import type { ListWidgetProps } from '../lib/listWidget'

export interface ListWidgetHandle {
    updateTimeline: (entries: { date: Date; props: ListWidgetProps }[]) => void
}

/** Only iPhones have the widget so far: see listWidget.ios.tsx. */
export const listWidget: ListWidgetHandle | null = null
