export function Divider({ vertical = false }: { vertical?: boolean }) { return <div className={vertical ? 'divider divider--vertical' : 'divider'} aria-hidden="true" /> }
