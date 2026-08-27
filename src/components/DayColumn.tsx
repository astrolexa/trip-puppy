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
    activities: any[];
  };
  selectedActivityId: string | null;
  onSelectActivity: (activity: any) => void;
  onAddActivityClick: (dayId: string) => void;
  isToday: boolean;
  currentTime: string;
  avatarUrl: string;
  onUpdateActivityTime: (activityId: string, newTime: string) => Promise<void>;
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
  showCost = false,
  currentUser = null,
}: DayColumnProps) {
  const { id, dayNumber, date, activities } = day;

  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [draggedTop, setDraggedTop] = React.useState<number>(0);
  const [draggedTimeLabel, setDraggedTimeLabel] = React.useState<string>('');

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

  return (
    <div id={`day-column-${dayNumber}`} className={`${styles.dayColumn} glass ${isToday ? styles.dayColumnToday : ''}`}>
      <div className={styles.dayHeader}>
        <div>
          <div className={styles.dayTitle}>
            Day {dayNumber}
            {isToday && <span className={styles.todayIndicator}>TODAY</span>}
          </div>
          <div className={styles.dayDate}>{formatDate(date)}</div>
        </div>
        <button
          onClick={() => onAddActivityClick(id)}
          className={styles.addActivityBtn}
          title="新增此日行程"
        >
          +
        </button>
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
              const segTotalHours = seg.endHour - seg.startHour;
              const segStartMinutes = seg.startHour * 60;
              const segHourMarkers: number[] = [];
              for (let h = seg.startHour; h <= seg.endHour; h++) {
                segHourMarkers.push(h);
              }
              
              const totalCols = seg.columns.length || 1;
              const itemsWithPosition = seg.activities.map((item) => {
                const colIndex = seg.columns.findIndex((col) => col.some((x) => x.act.id === item.act.id));
                const widthPercent = 100 / totalCols;
                const leftPercent = colIndex * widthPercent;
                return {
                  ...item,
                  widthPercent,
                  leftPercent,
                };
              });

              return (
                <React.Fragment key={seg.id}>
                  {/* Render Gap Break before Segment (except the first one) */}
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

                  <div 
                    className={styles.timelineGrid} 
                    style={{ height: `${segTotalHours * hourHeight}px` }}
                  >
                    {/* Hour Grid Lines */}
                    {segHourMarkers.map((hour) => {
                      const topPos = (hour - seg.startHour) * hourHeight;
                      const isLastHourOfSeg = hour === seg.endHour;
                      const isFirstHourOfSeg = hour === seg.startHour;
                      const hasNextSegment = segIdx < segments.length - 1;
                      const hasPrevSegment = segIdx > 0;
                      
                      const showLabel = !(
                        (isLastHourOfSeg && hasNextSegment) ||
                        (isFirstHourOfSeg && hasPrevSegment)
                      );

                      return (
                        <div 
                          key={hour} 
                          className={styles.hourRow} 
                          style={{ top: `${topPos}px` }}
                        >
                          {showLabel && (
                            <span className={styles.hourLabel}>
                              {String(hour).padStart(2, '0')}:00
                            </span>
                          )}
                          <div className={styles.hourLine} />
                        </div>
                      );
                    })}

                    {/* Absolute positioned cards & avatar */}
                    <div className={styles.timelineCardsContainer}>
                      {itemsWithPosition.map(({ act, range, widthPercent, leftPercent }) => {
                        const topPos = ((range.start - segStartMinutes) / 60) * hourHeight;
                        const cardHeight = Math.max(52, (range.duration / 60) * hourHeight);
                        const isCompact = cardHeight < 90;
                        const isCurrentDragging = draggingId === act.id;
                        
                        return (
                          <div
                            key={act.id}
                            className={`${styles.absoluteCardWrapper} ${isCurrentDragging ? styles.absoluteCardWrapperDragging : ''}`}
                            style={{
                              top: `${isCurrentDragging ? draggedTop : topPos}px`,
                              height: `${cardHeight}px`,
                              left: `${leftPercent}%`,
                              width: `calc(${widthPercent}% - 6px)`,
                            }}
                            onMouseDown={(e) => handleDragStart(e, act, topPos, range.duration, act.time, segStartMinutes, segTotalHours)}
                            onTouchStart={(e) => handleDragStart(e, act, topPos, range.duration, act.time, segStartMinutes, segTotalHours)}
                            onClick={(e) => handleCardClick(e, act)}
                          >
                            <ActivityCard
                              activity={
                                isCurrentDragging
                                  ? { ...act, time: draggedTimeLabel }
                                  : act
                              }
                              isActive={selectedActivityId === act.id}
                              onClick={() => {}}
                              isCompact={isCompact}
                              showCost={showCost}
                            />
                          </div>
                        );
                      })}

                      {/* Live Pikachu avatar inside segment grid if active */}
                      {isToday && seg.isPikachuInSegment && (
                        <div 
                          className={styles.liveAvatarAbsolute}
                          style={{
                            top: `${((currentMinutes - segStartMinutes) / 60) * hourHeight}px`,
                          }}
                        >
                          <div className={styles.liveAvatarLine} />
                          <img src={avatarUrl} className={styles.pikachuAvatarAbsolute} alt="Pikachu" />
                          <div className={styles.liveAvatarTimeLabelAbsolute}>
                            現在 {currentTime}
                          </div>
                        </div>
                      )}
                    </div>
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
