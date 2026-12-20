import type { Status } from '../../api/types';
export function StatusChip({ status }: { status: Status }) { const label = status[0].toUpperCase() + status.slice(1); return <span className={`chip ${status}`}>{label}</span>; }
