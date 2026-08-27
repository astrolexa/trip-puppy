'use client';

import React from 'react';
import styles from '@/styles/dashboard.module.css';

interface MapSidebarProps {
  activity: any | null;
  onClose: () => void;
  onEdit: (activity: any) => void;
  onDelete: (activityId: string) => Promise<void>;
}

const renderDescriptionWithImages = (text: string) => {
  // Regex to split by Markdown image ![alt](url) OR a plain image URL
  const regex = /(!\[.*?\]\((?:https?:\/\/|\/)[^\s]+?\)|(?:https?:\/\/|\/)[^\s]+?\.(?:png|jpg|jpeg|gif|webp|svg))/gi;
  const parts = text.split(regex);
  
  return parts.map((part, idx) => {
    // Check if it is a Markdown image
    const mdMatch = part.match(/!\[(.*?)\]\(((?:https?:\/\/|\/).*?)\)/i);
    if (mdMatch) {
      const alt = mdMatch[1];
      const url = mdMatch[2];
      return (
        <div key={idx} className="notes-image-container" style={{ margin: '10px 0' }}>
          <img 
            src={url} 
            alt={alt || "行程圖片"} 
            style={{ width: '100%', borderRadius: '12px', maxHeight: '220px', objectFit: 'cover', display: 'block', border: '1px solid rgba(255,255,255,0.1)' }} 
          />
          {alt && <div style={{ fontSize: '0.75rem', color: '#a0aec0', textAlign: 'center', marginTop: '4px' }}>{alt}</div>}
        </div>
      );
    }
    
    // Check if it is a plain image URL
    const isPlainImgUrl = part.match(/^(?:https?:\/\/|\/)[^\s]+?\.(?:png|jpg|jpeg|gif|webp|svg)$/i);
    if (isPlainImgUrl) {
      return (
        <div key={idx} className="notes-image-container" style={{ margin: '10px 0' }}>
          <img 
            src={part} 
            alt="行程圖片" 
            style={{ width: '100%', borderRadius: '12px', maxHeight: '220px', objectFit: 'cover', display: 'block', border: '1px solid rgba(255,255,255,0.1)' }} 
          />
        </div>
      );
    }
    
    return <span key={idx}>{part}</span>;
  });
};

export default function MapSidebar({
  activity,
  onClose,
  onEdit,
  onDelete,
}: MapSidebarProps) {
  if (!activity) {
    return (
      <div className={`${styles.sidebar} ${styles.sidebarEmpty} glass`}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        <h3>行程詳細資訊</h3>
        <p style={{ marginTop: '10px', fontSize: '0.85rem' }}>
          點擊時間軸上的任何活動卡片，即可在此查看詳細筆記、電子憑證網址，並檢視即時 Google 地圖！
        </p>
      </div>
    );
  }

  const { id, time, title, description, locationName, bookingUrl, bookingTag } = activity;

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

  // Google Maps Embed URL
  const mapEmbedUrl = locationName
    ? `https://maps.google.com/maps?q=${encodeURIComponent(locationName)}&t=&z=14&ie=UTF8&iwloc=&output=embed`
    : null;

  const handleDelete = async () => {
    if (confirm(`確定要刪除「${title}」這個活動嗎？`)) {
      await onDelete(id);
    }
  };

  return (
    <div className={`${styles.sidebar} glass`}>
      <div className={styles.sidebarHeader}>
        <span className={styles.sidebarTitle}>活動詳情</span>
        <button onClick={onClose} className={styles.closeSidebarBtn} title="關閉側邊欄">
          ✕
        </button>
      </div>

      <div className={styles.sidebarContent}>
        <div className={styles.sidebarDetails}>
          {/* Header Title & Tag */}
          <div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
              {time && <span className={styles.cardTime}>{time}</span>}
              {bookingTag && (
                <span className={`badge ${getBadgeClass(bookingTag)}`}>
                  {bookingTag}
                </span>
              )}
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#fff', lineHeight: '1.3' }}>
              {title}
            </h2>
          </div>

          {/* Description */}
          {description && (
            <div className={styles.detailSection}>
              <span className={styles.sectionLabel}>活動備忘與說明</span>
              <div className={styles.sectionValue} style={{ whiteSpace: 'pre-wrap' }}>
                {renderDescriptionWithImages(description)}
              </div>
            </div>
          )}

          {/* Location */}
          {locationName && (
            <div className={styles.detailSection}>
              <span className={styles.sectionLabel}>地點</span>
              <span className={styles.sectionValue}>{locationName}</span>
              
              {mapEmbedUrl && (
                <div className={styles.mapContainer}>
                  <iframe
                    title="Google Map Preview"
                    src={mapEmbedUrl}
                    className={styles.mapFrame}
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
              )}
            </div>
          )}

          {/* Booking Hyperlink */}
          {bookingUrl && (
            <div className={styles.detailSection} style={{ marginTop: '5px' }}>
              <span className={styles.sectionLabel}>行程超連結 / 憑證</span>
              <a
                href={bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.bookingLinkBtn}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <path d="M15 3h6v6" />
                  <path d="M10 14 21 3" />
                </svg>
                前往預訂網站 / 行程頁面
              </a>
            </div>
          )}

          {/* Edit / Delete Buttons */}
          <div className={styles.actionRow}>
            <button
              onClick={() => onEdit(activity)}
              className={`${styles.actionBtn} ${styles.editBtn}`}
            >
              編輯活動
            </button>
            <button
              onClick={handleDelete}
              className={`${styles.actionBtn} ${styles.deleteBtn}`}
            >
              刪除活動
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
