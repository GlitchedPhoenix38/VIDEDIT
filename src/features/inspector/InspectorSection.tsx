import type { ReactNode } from 'react'
import { Icon } from '../../shared/ui/Icon'
export function InspectorSection({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) { return <details className="inspector-section" open={defaultOpen}><summary>{title}<Icon name="chevron" size={14} /></summary><div className="inspector-section__body">{children}</div></details> }
