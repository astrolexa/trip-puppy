'use client';

import React from 'react';
import styles from '@/styles/dashboard.module.css';
import ActivityCard from './ActivityCard';
import { parseTimeRange } from '@/lib/time';

interface DayColumnProps {
  day: {
    id: string;
    dayNumber: number;
    date: string | Date;
    title?: string;
    activities: any[];
  };
  selectedActivityId: string | null;
  onSelectActivity: (activity: any) => void;
  onAddActivityClick: (dayId: string, initialTime?: string) => void;
  isToday: boolean;
  currentTime: string;
  avatarUrl: string;
  onUpdateActivityTime: (activityId: string, newTime: string) => Promise<void>;
  onQuickAddNote: (dayId: string, time: string, note: string) => Promise<void>;
  showCost?: boolean;
  currentUser?: any;
}

export default function DayColumn({
  day,
  selectedActivityId,
  onSelectActivity,
  onAddActivityClick,
  isToday,
  currentTime,
  avatarUrl,
  onUpdateActivityTime,
  onQuickAddNote,
  showCost = false,
  currentUser = null,
}: DayColumnProps) {
  const { id, dayNumber, date, title, activities } = day;

  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [draggedTop, setDraggedTop] = React.useState<number>(0);
  const [draggedTimeLabel, setDraggedTimeLabel] = React.useState<string>('');

  const [isExpanded, setIsExpanded] = React.useState(false);
  const [isEditingTitle, setIsEditingTitle] = React.useState(false);
  const [editTitleValue, setEditTitleValue] = React.useState(title || '');

  const [inlineNoteTime, setInlineNoteTime] = React.useState<string | null>(null);
  const [inlineNoteValue, setInlineNoteValue] = React.useState<string>('');

  const isDraggingRef = React.useRef(false);
  const startYRef = React.useRef(0);
  const startTopRef = React.useRef(0);
  const originalTimeStrRef = React.useRef('');
  const durationRef = React.useRef(0);
  const dragThresholdPassedRef = React.useRef(false);

  const draggedTimeLabelRef = React.useRef(draggedTimeLabel);
  draggedTimeLabelRef.current = draggedTimeLabel;
  const draggingIdRef = React.useRef(draggingId);
  draggingIdRef.current = draggingId;

  const segStartMinutesRef = React.useRef(0);
  const segTotalHoursRef = React.useRef(0);

  // Format date, e.g. "12/19 (六)"
  const formatDate = (dateVal: string | Date) => {
    const dObj = new Date(dateVal);
    const month = dObj.getMonth() + 1;
    const dateNum = dObj.getDate();
    const dayNames = ['日', '一', '二', '三', '四', '五', '六'];
    const dayOfWeek = dayNames[dObj.getDay()];
    return `${month}/${dateNum} (${dayOfWeek})`;
  };

  // Helper to convert time "HH:MM" to minutes for comparison
  const timeToMinutes = (tStr?: string) => {
    if (!tStr) return 0;
    const match = tStr.match(/^(\d{1,2})[:：](\d{2})/);
    if (!match) return 0;
    return parseInt(match[1]) * 60 + parseInt(match[2]);
  };

  // Partition activities into timed and unscheduled
  const timedActivities: { act: any; range: any }[] = [];
  const unscheduledActivities: any[] = [];

  activities.forEach((act) => {
    const range = parseTimeRange(act.time);
    if (range) {
      timedActivities.push({ act, range });
    } else {
      unscheduledActivities.push(act);
    }
  });

  // Sort timed activities by start time
  timedActivities.sort((a, b) => a.range.start - b.range.start);

  // Sort unscheduled by sequence
  unscheduledActivities.sort((a, b) => (a.sequence || 0) - (b.sequence || 0));

  // Determine timeline hours dynamically based on activities of this specific day
  let startHour = 8;
  let endHour = 18;
  const currentMinutes = timeToMinutes(currentTime);

  // Segment definition structure
  interface TimeSegment {
    id: string;
    startHour: number;
    endHour: number;
    activities: { act: any; range: any }[];
    isPikachuInSegment: boolean;
    columns: { act: any; range: any }[][];
  }

  // Merge items into segments if the gap between them is less than 150 minutes (2.5 hours)
  const segments: TimeSegment[] = [];
  const GAP_THRESHOLD = 150; // 2.5 hours

  timedActivities.forEach((item) => {
    let merged = false;
    if (segments.length > 0) {
      const lastSeg = segments[segments.length - 1];
      const lastSegEnd = Math.max(...lastSeg.activities.map(a => a.range.end));
      if (item.range.start - lastSegEnd < GAP_THRESHOLD) {
        lastSeg.activities.push(item);
        merged = true;
      }
    }
    if (!merged) {
      segments.push({
        id: `seg-${segments.length}`,
        startHour: 0,
        endHour: 0,
        activities: [item],
        isPikachuInSegment: false,
        columns: []
      });
    }
  });

  // Calculate grid start/end hours for each segment
  segments.forEach((seg) => {
    let earliest = 24 * 60;
    let latest = 0;
    seg.activities.forEach(item => {
      earliest = Math.min(earliest, item.range.start);
      latest = Math.max(latest, item.range.end);
    });

    let sHour = Math.max(0, Math.floor(earliest / 60) - 1);
    let eHour = Math.min(24, Math.ceil(latest / 60) + 1);

    if (eHour - sHour < 2) {
      eHour = Math.min(24, sHour + 2);
    }

    seg.startHour = sHour;
    seg.endHour = eHour;
  });

  // Handle today's state and detect if Pikachu is in any segment, or outside
  let activePikachuSegId: string | null = null;
  let showPikachuTopBanner = false;
  let showPikachuBottomBanner = false;

  if (isToday) {
    if (segments.length === 0) {
      // Empty day today: show a single tight segment around current time
      const currentHour = Math.floor(currentMinutes / 60);
      const sHour = Math.max(0, currentHour - 1);
      const eHour = Math.min(24, currentHour + 2);
      segments.push({
        id: 'seg-today-empty',
        startHour: sHour,
        endHour: eHour,
        activities: [],
        isPikachuInSegment: true,
        columns: []
      });
      activePikachuSegId = 'seg-today-empty';
    } else {
      let found = false;
      for (const seg of segments) {
        const segStartMinutes = seg.startHour * 60;
        const segEndMinutes = seg.endHour * 60;
        
        if (currentMinutes >= segStartMinutes - 60 && currentMinutes <= segEndMinutes + 60) {
          seg.isPikachuInSegment = true;
          const pikachuHour = Math.floor(currentMinutes / 60);
          seg.startHour = Math.min(seg.startHour, Math.max(0, pikachuHour - 1));
          seg.endHour = Math.max(seg.endHour, Math.min(24, pikachuHour + 2));
          activePikachuSegId = seg.id;
          found = true;
          break;
        }
      }
      
      if (!found) {
        const firstSegStart = segments[0].startHour * 60;
        const lastSegEnd = segments[segments.length - 1].endHour * 60;
        if (currentMinutes < firstSegStart) {
          showPikachuTopBanner = true;
        } else if (currentMinutes > lastSegEnd) {
          showPikachuBottomBanner = true;
        }
      }
    }
  }

  // Calculate local columns packing for each segment independently
  segments.forEach((seg) => {
    const cols: { act: any; range: any }[][] = [];
    seg.activities.forEach((item) => {
      let placed = false;
      for (let i = 0; i < cols.length; i++) {
        const col = cols[i];
        const lastItem = col[col.length - 1];
        if (item.range.start >= lastItem.range.end) {
          col.push(item);
          placed = true;
          break;
        }
      }
      if (!placed) {
        cols.push([item]);
      }
    });
    seg.columns = cols;
  });

  const hourHeight = 50; // pixels per hour
  const showTimeline = timedActivities.length > 0 || (isToday && segments.length > 0);

  const formatMinutesToTimeString = (minutes: number) => {
    const h = Math.floor(minutes / 60) % 24;
    const m = minutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const formatNewTimeStr = (originalTimeStr: string, startMinutes: number, duration: number) => {
    const isRange = originalTimeStr.includes('-') || originalTimeStr.includes('~') || originalTimeStr.includes('至') || originalTimeStr.includes('—');
    const startTimeStr = formatMinutesToTimeString(startMinutes);
    if (isRange) {
      const endTimeStr = formatMinutesToTimeString(startMinutes + duration);
      return `${startTimeStr} - ${endTimeStr}`;
    }
    return startTimeStr;
  };

  const handleDragMove = (clientY: number) => {
    const deltaY = clientY - startYRef.current;
    
    if (!dragThresholdPassedRef.current && Math.abs(deltaY) > 3) {
      dragThresholdPassedRef.current = true;
    }

    if (!dragThresholdPassedRef.current) return;

    let newTop = startTopRef.current + deltaY;
    const maxTop = segTotalHoursRef.current * hourHeight;
    newTop = Math.max(0, Math.min(newTop, maxTop));

    const minutesSinceStart = (newTop / hourHeight) * 60;
    const snappedMinutes = Math.round(minutesSinceStart / 5) * 5;
    const newStartMinutes = segStartMinutesRef.current + snappedMinutes;

    const snappedTop = ((snappedMinutes - segStartMinutesRef.current) / 60) * hourHeight;
    setDraggedTop(snappedTop);

    const newTimeLabel = formatNewTimeStr(
      originalTimeStrRef.current,
      newStartMinutes,
      durationRef.current
    );
    setDraggedTimeLabel(newTimeLabel);
  };

  const handleDragEnd = async () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    const activityId = draggingIdRef.current;
    const finalTimeStr = draggedTimeLabelRef.current;
    const originalTimeStr = originalTimeStrRef.current;

    setDraggingId(null);

    if (dragThresholdPassedRef.current && activityId && finalTimeStr !== originalTimeStr) {
      await onUpdateActivityTime(activityId, finalTimeStr);
    }
  };

  React.useEffect(() => {
    if (!draggingId) return;

    const handleMouseMove = (e: MouseEvent) => {
      handleDragMove(e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      handleDragMove(e.touches[0].clientY);
    };

    const handleMouseUp = () => {
      handleDragEnd();
    };

    const handleTouchEnd = () => {
      handleDragEnd();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [draggingId]);

  const handleDragStart = (
    e: React.MouseEvent | React.TouchEvent,
    act: any,
    initialTop: number,
    duration: number,
    originalTimeStr: string,
    segStartMinutes: number,
    segTotalHours: number
  ) => {
    if (e.type === 'mousedown') {
      const mouseEvent = e as React.MouseEvent;
      if (mouseEvent.button !== 0) return;
      startYRef.current = mouseEvent.clientY;
    } else {
      const touchEvent = e as React.TouchEvent;
      startYRef.current = touchEvent.touches[0].clientY;
    }

    isDraggingRef.current = true;
    startTopRef.current = initialTop;
    originalTimeStrRef.current = originalTimeStr;
    durationRef.current = duration;
    dragThresholdPassedRef.current = false;
    
    segStartMinutesRef.current = segStartMinutes;
    segTotalHoursRef.current = segTotalHours;

    setDraggingId(act.id);
    setDraggedTop(initialTop);
    
    const parsedTime = parseTimeRange(originalTimeStr);
    const timeLabel = parsedTime ? `${parsedTime.startStr} - ${parsedTime.endStr}` : originalTimeStr;
    setDraggedTimeLabel(timeLabel);
  };

  const handleCardClick = (e: React.MouseEvent, act: any) => {
    if (dragThresholdPassedRef.current) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    onSelectActivity(act);
  };

  const calculateDailyCosts = () => {
    let eur = 0;
    let twd = 0;
    let usd = 0;
    activities.forEach(act => {
      if (act.cost) {
        if (act.currency === 'TWD') {
          twd += Number(act.cost);
        } else if (act.currency === 'USD') {
          usd += Number(act.cost);
        } else {
          eur += Number(act.cost);
        }
      }
    });
    return { eur, twd, usd };
  };

  const dailyCosts = calculateDailyCosts();
  const hasDailyCosts = dailyCosts.eur > 0 || dailyCosts.twd > 0 || dailyCosts.usd > 0;

  const handleSaveTitle = async () => {
    try {
      const res = await fetch(`/api/itinerary/day/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editTitleValue })
      });
      if (res.ok) {
        setIsEditingTitle(false);
        // We rely on local state or parent refresh, for now just local update is fine since day object isn't completely mutable here, but let's assume parent will refresh eventually.
        day.title = editTitleValue;
      }
    } catch (err) {
      console.error(err);
      alert('更新標題失敗');
    }
  };

  return (
    <div id={`day-column-${dayNumber}`} className={`${styles.dayColumn} ${isToday ? styles.dayColumnToday : ''} ${isExpanded ? styles.dayColumnExpanded : ''}`}>
      <div className={styles.dayHeader}>
        <div style={{ flex: 1 }}>
          <div className={styles.dayTitle}>
            Day {dayNumber}
            {isToday && <span className={styles.todayIndicator}>TODAY</span>}
          </div>
          <div className={styles.dayDate}>{formatDate(date)}</div>
          
          <div className={styles.dayTitleEditContainer}>
            {isEditingTitle ? (
              <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                <input 
                  type="text" 
                  value={editTitleValue} 
                  onChange={(e) => setEditTitleValue(e.target.value)} 
                  className={styles.titleInput}
                  placeholder="輸入行程標題..."
                  autoFocus
                />
                <button onClick={handleSaveTitle} className={styles.titleSaveBtn}>✓</button>
                <button onClick={() => setIsEditingTitle(false)} className={styles.titleCancelBtn}>✕</button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                <span className={styles.dayCustomTitle}>{day.title || '點擊新增標題...'}</span>
                <button onClick={() => setIsEditingTitle(true)} className={styles.titleEditBtn} title="編輯標題">✏️</button>
              </div>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className={styles.expandActivityBtn}
            title={isExpanded ? "縮小" : "展開至全螢幕"}
          >
            {isExpanded ? '🗗' : '⤢'}
          </button>
          <button
            onClick={() => onAddActivityClick(id)}
            className={styles.addActivityBtn}
            title="新增此日行程"
          >
            +
          </button>
        </div>
      </div>

      {currentUser?.username === 'vada' && hasDailyCosts && (
        <div className={styles.dayCostSummary}>
          💰 今日預算: {[
            dailyCosts.eur > 0 ? `€${dailyCosts.eur}` : '',
            dailyCosts.usd > 0 ? `$${dailyCosts.usd}` : '',
            dailyCosts.twd > 0 ? `NT$${dailyCosts.twd}` : '',
          ].filter(Boolean).join(' + ')}
        </div>
      )}

      <div className={`${styles.activityList} ${showTimeline ? styles.timelineActivityList : ''}`}>
        {/* Unscheduled Activities Section */}
        {unscheduledActivities.length > 0 && (
          <div className={styles.unscheduledSection}>
            <div className={styles.unscheduledTitle}>彈性 / 未定時活動</div>
            <div className={styles.unscheduledList}>
              {unscheduledActivities.map((act) => (
                <div key={act.id} className={styles.unscheduledItem}>
                  <ActivityCard
                    activity={act}
                    isActive={selectedActivityId === act.id}
                    onClick={() => onSelectActivity(act)}
                    showCost={showCost}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Compact Pikachu Avatar Row (only if today has no timeline grid) */}
        {isToday && !showTimeline && (
          <div className={styles.liveAvatarRow} style={{ margin: '8px 0 0 0' }}>
            <div className={styles.liveAvatarLineDot}>
              <img src={avatarUrl} className={styles.pikachuAvatar} alt="Pikachu" />
            </div>
            <div className={styles.liveAvatarTimeLabel}>
              <span className={styles.livePulse} />
              現在位置 {currentTime}
            </div>
          </div>
        )}

        {/* Timed Activities Grid */}
        {showTimeline && (
          <>
            {/* Top Status Banner if current time is before the grid */}
            {isToday && showPikachuTopBanner && (
              <div className={styles.liveAvatarStatusBanner}>
                <img src={avatarUrl} className={styles.pikachuAvatarMini} alt="Pikachu" />
                <span className={styles.livePulse} />
                現在 {currentTime} (行程尚未開始) 💤
              </div>
            )}

            {segments.map((seg, segIdx) => {
              const listItems: any[] = [];
              
              // 加入整點標記
              for (let h = seg.startHour; h <= seg.endHour; h++) {
                listItems.push({ type: 'hour', hour: h, timeInMinutes: h * 60, end: h * 60, id: `hour-${h}` });
              }
              
              // 加入活動卡片
              seg.activities.forEach((item) => {
                listItems.push({ type: 'card', act: item.act, range: item.range, timeInMinutes: item.range.start, end: item.range.end, id: `card-${item.act.id}` });
              });

              // 加入目前時間指示器
              if (isToday && seg.isPikachuInSegment) {
                listItems.push({ type: 'avatar', timeInMinutes: currentMinutes, end: currentMinutes, id: 'avatar-current' });
              }

              // 依時間排序
              listItems.sort((a, b) => {
                if (a.timeInMinutes === b.timeInMinutes) {
                  // 如果時間相同，hour / avatar 優先於 card
                  const weight = { hour: 0, avatar: 1, card: 2 };
                  const weightDiff = weight[a.type as keyof typeof weight] - weight[b.type as keyof typeof weight];
                  if (weightDiff !== 0) return weightDiff;
                  
                  // 如果都是 card，時間越長的排越前面，才能成為父容器
                  const aEnd = a.end || a.timeInMinutes;
                  const bEnd = b.end || b.timeInMinutes;
                  return bEnd - aEnd;
                }
                return a.timeInMinutes - b.timeInMinutes;
              });

              // Build tree structure
              const root = { id: 'root', type: 'root', children: [] as any[], end: Infinity };
              const stack = [root];

              listItems.forEach(item => {
                item.children = [];
                // Pop items from stack if they have ended
                while (stack.length > 1 && item.timeInMinutes >= stack[stack.length - 1].end) {
                  stack.pop();
                }
                // Add to current parent
                stack[stack.length - 1].children.push(item);
                // Push to stack if it's a card with a duration (so it can contain others)
                if (item.type === 'card' && item.end > item.timeInMinutes) {
                  stack.push(item);
                }
              });

              const renderTree = (items: any[], depth = 0): React.ReactNode => {
                return items.map((item) => {
                  if (item.type === 'hour') {
                    const timeStr = `${String(item.hour).padStart(2, '0')}:00`;
                    const isAdding = inlineNoteTime === timeStr;

                    return (
                      <div 
                        key={item.id} 
                        style={{ display: 'flex', alignItems: 'center', gap: '12px', zIndex: 1, marginTop: '8px', marginBottom: '8px', position: 'relative' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span style={{ fontSize: '0.8rem', color: depth > 0 ? 'hsl(var(--muted))' : 'hsl(var(--muted))', width: depth > 0 ? 'auto' : '40px', textAlign: 'right', fontWeight: 600 }}>
                          {timeStr}
                        </span>
                        
                        <div style={{ height: '1px', flex: 1, background: depth > 0 ? 'rgba(var(--fg-rgb), 0.05)' : 'rgba(var(--fg-rgb), 0.1)', position: 'relative' }}>
                          {!isAdding && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setInlineNoteTime(timeStr);
                              }}
                              style={{ position: 'absolute', right: '0', top: '-12px', background: 'transparent', border: 'none', color: 'hsl(var(--muted))', cursor: 'pointer', fontSize: '1.2rem', padding: '0 8px' }}
                              title={`在此時間 (${timeStr}) 快速新增備註`}
                            >
                              +
                            </button>
                          )}
                        </div>

                        {isAdding && (
                          <div style={{ position: 'absolute', left: depth > 0 ? '50px' : '90px', right: '0', zIndex: 10, display: 'flex', gap: '8px' }}>
                            <input
                              type="text"
                              autoFocus
                              placeholder="輸入備註事項後按 Enter..."
                              value={inlineNoteValue}
                              onChange={(e) => setInlineNoteValue(e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => {
                                e.stopPropagation();
                                if (e.key === 'Enter') {
                                  if (inlineNoteValue.trim()) {
                                    onQuickAddNote(id, timeStr, inlineNoteValue.trim());
                                  }
                                  setInlineNoteTime(null);
                                  setInlineNoteValue('');
                                } else if (e.key === 'Escape') {
                                  setInlineNoteTime(null);
                                  setInlineNoteValue('');
                                }
                              }}
                              onBlur={() => {
                                setInlineNoteTime(null);
                                setInlineNoteValue('');
                              }}
                              style={{ flex: 1, padding: '6px 12px', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--accent))', background: 'rgba(11, 20, 43, 0.95)', color: 'hsl(var(--foreground))', fontSize: '0.9rem', outline: 'none' }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  } else if (item.type === 'avatar') {
                    return (
                      <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', zIndex: 2, margin: '4px 0' }}>
                        {depth === 0 && <div style={{ width: '40px' }} />}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(var(--accent-rgb), 0.1)', padding: '4px 12px', borderRadius: 'var(--radius)', border: '1px solid rgba(var(--accent-rgb), 0.3)' }}>
                          <img src={avatarUrl} style={{ width: '24px', height: '24px' }} alt="Pikachu" />
                          <span style={{ fontSize: '0.8rem', color: 'hsl(var(--accent))', fontWeight: 600 }}>現在 {currentTime}</span>
                        </div>
                      </div>
                    );
                  } else {
                    const { act } = item;
                    return (
                      <div key={item.id} style={{ display: 'flex', paddingLeft: depth === 0 ? '64px' : '0', zIndex: 1, position: 'relative', margin: '4px 0' }}>
                        {/* 卡片左側的小圓點 (僅在最外層顯示) */}
                        {depth === 0 && (
                          <div style={{ position: 'absolute', left: '43px', top: '24px', width: '8px', height: '8px', borderRadius: '50%', background: 'hsl(var(--accent))', boxShadow: '0 0 8px hsl(var(--accent))' }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <ActivityCard
                            activity={act}
                            isActive={selectedActivityId === act.id}
                            onClick={(e) => handleCardClick(e as any, act)}
                            isCompact={depth > 0}
                            showCost={showCost}
                          >
                            {item.children.length > 0 && renderTree(item.children, depth + 1)}
                          </ActivityCard>
                        </div>
                      </div>
                    );
                  }
                });
              };

              return (
                <React.Fragment key={seg.id}>
                  {/* 分段間隔 */}
                  {segIdx > 0 && (
                    <div className={styles.timelineGapBreak}>
                      <span className={`${styles.gapTimeLabel} ${styles.gapTimeLabelTop}`}>
                        {String(segments[segIdx - 1].endHour).padStart(2, '0')}:00
                      </span>
                      <div className={styles.gapLine} />
                      <span className={`${styles.gapTimeLabel} ${styles.gapTimeLabelBottom}`}>
                        {String(seg.startHour).padStart(2, '0')}:00
                      </span>
                    </div>
                  )}

                  {/* 樹狀結構彈性垂直列表佈局 */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingBottom: '16px', position: 'relative' }}>
                    {/* 左側連續虛線 */}
                    <div style={{ position: 'absolute', left: '46px', top: '16px', bottom: '16px', width: '1px', borderLeft: '2px dashed rgba(var(--fg-rgb), 0.1)', zIndex: 0 }} />

                    {renderTree(root.children)}
                  </div>
                </React.Fragment>
              );
            })}

            {/* Bottom Status Banner if current time is after the grid */}
            {isToday && showPikachuBottomBanner && (
              <div className={styles.liveAvatarStatusBanner} style={{ marginTop: '8px' }}>
                <img src={avatarUrl} className={styles.pikachuAvatarMini} alt="Pikachu" />
                <span className={styles.livePulse} />
                現在 {currentTime} (今日行程已結束) 🌙
              </div>
            )}
          </>
        )}

        {/* Empty State (No activities at all and not today) */}
        {!showTimeline && unscheduledActivities.length === 0 && !isToday && (
          <div className={styles.noActivities}>
            無安排行程
          </div>
        )}

        {/* Empty State for today (No activities at all but is today) */}
        {!showTimeline && unscheduledActivities.length === 0 && isToday && (
          <div className={styles.noActivities} style={{ marginTop: '12px', marginBottom: '12px' }}>
            本日無安排行程
          </div>
        )}
      </div>
    </div>
  );
}
