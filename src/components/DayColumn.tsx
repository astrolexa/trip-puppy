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
}

export default function DayColumn({
  day,
  selectedActivityId,
  onSelectActivity,
  onAddActivityClick,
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

  return (
    <div className={`${styles.dayColumn} glass`}>
      <div className={styles.dayHeader}>
        <div>
          <div className={styles.dayTitle}>Day {dayNumber}</div>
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
        {activities.length === 0 ? (
          <div style={{
            fontSize: '0.8rem',
            color: '#4a5568',
            textAlign: 'center',
            marginTop: '20px',
            fontStyle: 'italic'
          }}>
            無安排行程
          </div>
        ) : (
          activities.map((act) => (
            <ActivityCard
              key={act.id}
              activity={act}
              isActive={selectedActivityId === act.id}
              onClick={() => onSelectActivity(act)}
            />
          ))
        )}
      </div>
    </div>
  );
}
