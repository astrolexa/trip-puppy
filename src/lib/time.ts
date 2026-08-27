export interface TimeRange {
  start: number;     // minutes from 00:00
  end: number;       // minutes from 00:00
  startStr: string;  // e.g. "10:00"
  endStr: string;    // e.g. "12:00"
  duration: number;  // duration in minutes
}

export function parseTimeRange(timeStr?: string | null): TimeRange | null {
  if (!timeStr) return null;
  const clean = timeStr.trim();
  if (!clean) return null;

  // Pattern: "HH:MM - HH:MM" or "HH:MM ~ HH:MM" or "HH:MM-HH:MM"
  const rangeMatch = clean.match(/^(\d{1,2})[:：](\d{2})\s*[-~至—]\s*(\d{1,2})[:：](\d{2})/);
  if (rangeMatch) {
    const startHour = parseInt(rangeMatch[1]);
    const startMin = parseInt(rangeMatch[2]);
    const endHour = parseInt(rangeMatch[3]);
    const endMin = parseInt(rangeMatch[4]);
    
    const start = startHour * 60 + startMin;
    let end = endHour * 60 + endMin;
    
    // If end time is earlier than start time, assume it spans midnight (overnight)
    if (end < start) {
      end += 24 * 60;
    }
    
    return {
      start,
      end,
      startStr: `${String(startHour).padStart(2, '0')}:${String(startMin).padStart(2, '0')}`,
      endStr: `${String(endHour % 24).padStart(2, '0')}:${String(endMin).padStart(2, '0')}`,
      duration: end - start,
    };
  }

  // Pattern: "HH:MM" (single start time)
  const singleMatch = clean.match(/^(\d{1,2})[:：](\d{2})/);
  if (singleMatch) {
    const startHour = parseInt(singleMatch[1]);
    const startMin = parseInt(singleMatch[2]);
    
    const start = startHour * 60 + startMin;
    // Default duration is 60 minutes
    const end = start + 60;
    
    const endHour = Math.floor(end / 60) % 24;
    const endMin = end % 60;
    
    return {
      start,
      end,
      startStr: `${String(startHour).padStart(2, '0')}:${String(startMin).padStart(2, '0')}`,
      endStr: `${String(endHour).padStart(2, '0')}:${String(endMin).padStart(2, '0')}`,
      duration: 60,
    };
  }

  return null;
}
