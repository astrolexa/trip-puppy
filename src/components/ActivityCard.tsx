'use client';

import React from 'react';
import styles from '@/styles/dashboard.module.css';

interface ActivityCardProps {
  activity: {
    id: string;
    time?: string;
    title: string;
    locationName?: string;
    bookingTag?: string;
    bookingUrl?: string;
  };
  isActive: boolean;
  onClick: () => void;
}

export default function ActivityCard({
  activity,
  isActive,
  onClick,
}: ActivityCardProps) {
  const { time, title, locationName, bookingTag, bookingUrl } = activity;

  // Resolve status tag badge class
  const getBadgeClass = (tag?: string) => {
    switch (tag) {
      case '已訂位':
        return styles.badgeReserved || 'badge badge-reserved';
      case '已付款':
        return styles.badgePaid || 'badge badge-paid';
      case '尚須訂位':
        return styles.badgePending || 'badge badge-pending';
      case '須尋找':
        return styles.badgeSearch || 'badge badge-search';
      default:
        return styles.badgePending || 'badge badge-pending';
    }
  };

  return (
    <div
      className={`${styles.activityCard} ${isActive ? styles.activityCardActive : ''}`}
      onClick={onClick}
    >
      <div className={styles.cardHeader}>
        {time && <span className={styles.cardTime}>{time}</span>}
        {bookingTag && (
          <span className={`badge ${getBadgeClass(bookingTag)}`}>
            {bookingTag}
          </span>
        )}
      </div>

      <div className={styles.cardTitle}>{title}</div>

      {locationName && (
        <div className={styles.cardLocation}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{locationName}</span>
        </div>
      )}

      {bookingUrl && (
        <div style={{ position: 'absolute', bottom: '12px', right: '12px', opacity: 0.5 }}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 3h6v6" />
            <path d="M10 14 21 3" />
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
          </svg>
        </div>
      )}
    </div>
  );
}
