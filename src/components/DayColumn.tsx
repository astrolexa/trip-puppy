'use client';

import React from 'react';
import styles from '@/styles/dashboard.module.css';
import ActivityCard from './ActivityCard';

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
}

export default function DayColumn({
  day,
  selectedActivityId,
  onSelectActivity,
  onAddActivityClick,
  isToday,
  currentTime,
  avatarUrl,
}: DayColumnProps) {
  const { id, dayNumber, date, activities } = day;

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
    const match = tStr.match(/^(\d{1,2}):(\d{2})/);
    if (!match) return 0;
    return parseInt(match[1]) * 60 + parseInt(match[2]);
  };

  // Process activities list and insert Pikachu avatar chronologically if it is today
  const renderedItems: any[] = [];
  const currentMinutes = timeToMinutes(currentTime);
  let avatarInserted = false;

  if (isToday) {
    if (activities.length === 0) {
      renderedItems.push({ type: 'avatar' });
    } else {
      // Sort activities chronologically by time
      const sortedActivities = [...activities].sort(
        (a, b) => timeToMinutes(a.time) - timeToMinutes(b.time)
      );

      for (let i = 0; i < sortedActivities.length; i++) {
        const act = sortedActivities[i];
        const actMinutes = timeToMinutes(act.time);

        if (!avatarInserted && currentMinutes < actMinutes) {
          renderedItems.push({ type: 'avatar' });
          avatarInserted = true;
        }
        renderedItems.push({ type: 'activity', data: act });
      }

      if (!avatarInserted) {
        renderedItems.push({ type: 'avatar' });
        avatarInserted = true;
      }
    }
  } else {
    activities.forEach((act) => {
      renderedItems.push({ type: 'activity', data: act });
    });
  }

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

      <div className={styles.activityList}>
        {renderedItems.length === 0 ? (
          <div style={{
            fontSize: '0.8rem',
            color: '#718096',
            textAlign: 'center',
            marginTop: '20px',
            fontStyle: 'italic'
          }}>
            無安排行程
          </div>
        ) : (
          renderedItems.map((item, index) => {
            if (item.type === 'avatar') {
              return (
                <div key="pikachu-avatar" className={styles.liveAvatarRow}>
                  <div className={styles.liveAvatarLineDot}>
                    <img src={avatarUrl} className={styles.pikachuAvatar} alt="Pikachu" />
                  </div>
                  <div className={styles.liveAvatarTimeLabel}>
                    <span className={styles.livePulse} />
                    現在位置 {currentTime}
                  </div>
                </div>
              );
            } else {
              const act = item.data;
              return (
                <div key={act.id} className={styles.timelineItemWrapper}>
                  <div className={styles.timelineDot} />
                  <ActivityCard
                    activity={act}
                    isActive={selectedActivityId === act.id}
                    onClick={() => onSelectActivity(act)}
                  />
                </div>
              );
            }
          })
        )}
      </div>
    </div>
  );
}
