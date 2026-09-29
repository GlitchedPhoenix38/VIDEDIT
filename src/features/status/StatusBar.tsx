import { JobStatus } from './JobStatus'
export function StatusBar() { return <footer className="status-bar"><span className="status-bar__project">LOCAL PROJECT · UNSAVED CHANGES</span><JobStatus /><span className="status-bar__hint">V Select · B Blade · T Trim</span></footer> }
