'use client';

import React from 'react';
import styles from '@/styles/dashboard.module.css';
import { parseTimeRange } from '@/lib/time';

interface ActivityCardProps {
  activity: {
    id: string;
    time?: string;
    title: string;
    locationName?: string;
    bookingTag?: string;
    bookingUrl?: string;
    category?: string;
    description?: string;
    cost?: number | null;
    currency?: string;
  };
  isActive: boolean;
  onClick: (e?: React.MouseEvent) => void;
  isCompact?: boolean;
  showCost?: boolean;
}

const extractFirstImageUrl = (description?: string): string | null => {
  if (!description) return null;
  // Match Markdown image syntax: ![alt](url)
  const mdImgRegex = /!\[.*?\]\(((?:https?:\/\/|\/).*?)\)/i;
  const mdMatch = description.match(mdImgRegex);
  if (mdMatch) return mdMatch[1];
  
  // Match plain image URL
  const plainUrlRegex = /((?:https?:\/\/|\/)[^\s]+?\.(?:png|jpg|jpeg|gif|webp|svg))/i;
  const plainMatch = description.match(plainUrlRegex);
  if (plainMatch) return plainMatch[1];
  
  return null;
};

export function detectCategory(activity: any): string {
  if (activity.category) return activity.category;
  
  const title = (activity.title || '').toLowerCase();
  const desc = (activity.description || '').toLowerCase();
  const loc = (activity.locationName || '').toLowerCase();
  const url = (activity.bookingUrl || '').toLowerCase();

  // 1. Tours
  if (url.includes('kkday') || url.includes('getyourguide') || url.includes('klook') || title.includes('一日遊') || title.includes('套票') || title.includes('體驗') || title.includes('探險') || title.includes('雪橇') || title.includes('摩托車') || title.includes('破冰船')) {
    return 'tour';
  }
  
  // 2. Hotels
  if (title.includes('飯店') || title.includes('酒店') || title.includes('旅館') || title.includes('住宿') || title.includes('igloo') || title.includes('glass') || title.includes('airbnb') || title.includes('hostel') || title.includes('resort') || title.includes('入住') || desc.includes('check-in') || desc.includes('check in')) {
    return 'hotel';
  }
  
  // 3. Restaurants
  if (title.includes('餐廳') || title.includes('美食') || title.includes('午餐') || title.includes('晚餐') || title.includes('早餐') || title.includes('下午茶') || title.includes('吃') || title.includes('食') || title.includes('nili') || title.includes('restaurant') || title.includes('lunch') || title.includes('dinner') || title.includes('cafe') || title.includes('café') || title.includes('buffet') || loc.includes('restaurant') || loc.includes('cafe') || loc.includes('café')) {
    if (title.includes('晚餐') || title.includes('dinner') || title.includes('night') || title.includes('夜') || title.includes('18:') || title.includes('19:') || title.includes('20:')) {
      return 'dinner';
    }
    return 'lunch';
  }
  
  return 'sightseeing';
}

export default function ActivityCard({
  activity,
  isActive,
  onClick,
  isCompact = false,
  showCost = false,
  children,
}: ActivityCardProps & { children?: React.ReactNode }) {
  const { time, title, locationName, bookingTag, bookingUrl, description, cost, currency } = activity;
  const category = detectCategory(activity);
  
  const parsedTime = parseTimeRange(time);
  const displayTime = parsedTime ? `${parsedTime.startStr} - ${parsedTime.endStr}` : time;

  const firstImage = extractFirstImageUrl(description);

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

  const getCategoryClass = (cat: string) => {
    switch (cat) {
      case 'lunch':
        return styles.cardLunch;
      case 'dinner':
        return styles.cardDinner;
      case 'hotel':
        return styles.cardHotel;
      case 'tour':
        return styles.cardTour;
      default:
        return styles.cardSightseeing;
    }
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'lunch':
        return '☀️ 🍽️';
      case 'dinner':
        return '🌙 🍽️';
      case 'hotel':
        return '🏨';
      case 'tour':
        return '🎟️';
      case 'memo':
        return '📝';
      default:
        return '📍';
    }
  };

  if (category === 'memo') {
    return (
      <div
        className={`${styles.activityCard} ${isActive ? styles.activityCardActive : ''}`}
        onClick={(e) => { e.stopPropagation(); onClick(e); }}
        style={{ padding: '10px 14px', background: 'rgba(var(--fg-rgb), 0.03)', border: '1px solid rgba(var(--fg-rgb), 0.08)', borderRadius: 'var(--radius)', marginTop: '4px' }}
      >
        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
          <span style={{ fontSize: '1rem' }}>📝</span>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '2px' }}>
              <span style={{ fontSize: '0.75rem', color: 'hsl(var(--muted))' }}>{displayTime}</span>
            </div>
            <div style={{ fontSize: '0.95rem', color: 'hsl(var(--foreground))', lineHeight: 1.4 }}>{title}</div>
            {description && <div style={{ fontSize: '0.85rem', color: 'hsl(var(--muted))', marginTop: '4px' }}>{description}</div>}
          </div>
        </div>
        
        {children && (
          <div className="activity-card-children" style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed rgba(var(--fg-rgb), 0.1)' }}>
            {children}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`${styles.activityCard} ${isActive ? styles.activityCardActive : ''} ${getCategoryClass(category)} ${isCompact ? styles.activityCardCompact : ''}`}
      onClick={(e) => { e.stopPropagation(); onClick(e); }}
    >
      <div className={styles.cardHeader}>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <span className={styles.categoryIndicator} title={category}>
            {getCategoryIcon(category)}
          </span>
          {displayTime && <span className={styles.cardTime}>{displayTime}</span>}
        </div>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          {showCost && cost !== undefined && cost !== null && (
            <span className={styles.costBadge}>
              {currency === 'TWD' ? 'NT$' : currency === 'USD' ? '$' : '€'}{cost}
            </span>
          )}
          {bookingTag && (
            <span className={`badge ${getBadgeClass(bookingTag)}`}>
              {bookingTag}
            </span>
          )}
        </div>
      </div>

      {firstImage ? (
        <div className={styles.cardBodyWithImage}>
          <img src={firstImage} className={styles.cardThumbnail} alt={title} />
          <div className={styles.cardTextContent}>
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
            <div className="pdf-export-details" style={{ display: 'none', fontSize: '0.85rem', color: 'hsl(var(--muted))', marginTop: '8px', whiteSpace: 'pre-wrap' }}>
              {description}
            </div>
          </div>
        </div>
      ) : (
        <>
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
          <div className="pdf-export-details" style={{ display: 'none', fontSize: '0.85rem', color: 'hsl(var(--muted))', marginTop: '8px', whiteSpace: 'pre-wrap' }}>
            {description}
          </div>
        </>
      )}

      {bookingUrl && (
        <div style={{ position: 'absolute', bottom: '10px', right: '10px', opacity: 0.5 }}>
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

      {children && (
        <div className="activity-card-children" style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px dashed rgba(var(--fg-rgb), 0.1)' }}>
          {children}
        </div>
      )}
    </div>
  );
}
