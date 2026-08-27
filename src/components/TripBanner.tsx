'use client';

import React, { useState } from 'react';
import styles from '@/styles/dashboard.module.css';

interface TripBannerProps {
  trip: {
    id: string;
    title: string;
    coverImage?: string | null;
    summary?: string | null;
    startDate: string | Date;
    endDate: string | Date;
  };
  stats: {
    total: number;
    reserved: number;
    paid: number;
    pending: number;
    search: number;
  };
  onUpdate: () => Promise<void>;
  onSelectTag: (tag: string | null) => void;
  activeFilterTag: string | null;
  themeMode: 'dark' | 'light';
  currentUser?: any;
  totalCost?: { eur: number; twd: number; usd: number } | null;
}

export default function TripBanner({
  trip,
  stats,
  onUpdate,
  onSelectTag,
  activeFilterTag,
  themeMode,
  currentUser = null,
  totalCost = null,
}: TripBannerProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(trip.title);
  const [coverImage, setCoverImage] = useState(trip.coverImage || '');
  const [summary, setSummary] = useState(trip.summary || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Default fallback cover images (Dark: Discovered Travel Aurora, Light: Pink Snow Forest)
  const defaultDarkCover = 'https://discoveredtravel.com.tw/images/2400-IkMcU4Zvsa89uvMejLypiafGWs555U2WoEu2AYrS.webp';
  const defaultLightCover = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcThTuym2MRCPHmQs7ANkEbcJni6Al41sWbf8201xutPJfURRnxosSTKT6g&s=10';
  
  const defaultCover = themeMode === 'light' ? defaultLightCover : defaultDarkCover;
  
  // Any of our predefined default covers are dynamically switched on theme change
  const isDefaultImage = 
    coverImage.includes('photo-1542601906990-b4d3fb778b09') || // Sprout
    coverImage.includes('photo-1483168527879-c66136b56105') || // Old Dark Aurora
    coverImage.includes('photo-1517462964-21fdcec3f25b') ||    // Old Light Pink Forest
    coverImage.includes('2400-IkMcU4Zvsa89uvMejLypiafGWs555U2WoEu2AYrS') || // New Dark Aurora
    coverImage.includes('ANd9GcThTuym2MRCPHmQs7ANkEbcJni6Al41sWbf8201xutPJfURRnxosSTKT6g'); // New Light Forest
    
  const bannerBg = (coverImage && !isDefaultImage) ? coverImage : defaultCover;

  // Format dates
  const formatDateRange = (start: string | Date, end: string | Date) => {
    const s = new Date(start);
    const e = new Date(end);
    return `${s.getFullYear()}/${s.getMonth() + 1}/${s.getDate()} - ${e.getFullYear()}/${e.getMonth() + 1}/${e.getDate()}`;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('旅程名稱不能為空');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/trip', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId: trip.id,
          title: title.trim(),
          coverImage: coverImage.trim(),
          summary: summary.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '更新失敗');

      await onUpdate();
      setIsEditing(false);
    } catch (err: any) {
      setError(err.message || '更新失敗，請稍後再試');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`${styles.tripBanner} ${isCollapsed ? styles.bannerCollapsed : ''}`}
      style={{ backgroundImage: `url(${bannerBg})` }}
    >
      <div className={styles.bannerOverlay} />

      {/* Collapse Toggle Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className={styles.collapseBannerBtn}
        title={isCollapsed ? '展開橫幅資訊' : '收合橫幅以騰出空間'}
      >
        {isCollapsed ? '▼ 展開' : '▲ 收合'}
      </button>

      <div className={`${styles.bannerContent} ${isCollapsed ? styles.bannerContentCollapsed : ''}`}>
        <div className={styles.bannerInfo}>
          <div className={styles.tripTitleWrapper}>
            <h1 className={`${styles.tripTitle} ${isCollapsed ? styles.tripTitleCollapsed : ''}`}>
              {trip.title}
            </h1>
            {!isCollapsed && (
              <button
                onClick={() => {
                  setTitle(trip.title);
                  setCoverImage(trip.coverImage || '');
                  setSummary(trip.summary || '');
                  setError('');
                  setIsEditing(true);
                }}
                className={styles.editBannerBtn}
                title="編輯旅程基本資訊"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>
            )}
          </div>

          {!isCollapsed && (
            <div className={styles.tripDates}>
              🗓️ {formatDateRange(trip.startDate, trip.endDate)}
            </div>
          )}

          {!isCollapsed && trip.summary && (
            <p className={styles.tripSummary}>{trip.summary}</p>
          )}
        </div>

        {/* Statistics badging (Click to filter) */}
        <div className={`${styles.bannerStats} ${isCollapsed ? styles.bannerStatsCollapsed : ''}`}>
          <div
            className={`${styles.statCard} ${activeFilterTag === null ? styles.statCardActive : ''}`}
            onClick={() => onSelectTag(null)}
            title="顯示所有行程活動"
          >
            <div className={styles.statVal}>{stats.total} 個</div>
            <div className={styles.statLabel}>總行程活動</div>
          </div>
          <div
            className={`${styles.statCard} ${activeFilterTag === '已訂位' ? styles.statCardActive : ''}`}
            onClick={() => onSelectTag('已訂位')}
            title="僅顯示已訂位項目"
          >
            <div className={styles.statVal} style={{ color: 'hsl(var(--aurora))' }}>
              {stats.reserved}
            </div>
            <div className={styles.statLabel}>已訂位</div>
          </div>
          <div
            className={`${styles.statCard} ${activeFilterTag === '已付款' ? styles.statCardActive : ''}`}
            onClick={() => onSelectTag('已付款')}
            title="僅顯示已付款項目"
          >
            <div className={styles.statVal} style={{ color: 'hsl(var(--polar))' }}>
              {stats.paid}
            </div>
            <div className={styles.statLabel}>已付款</div>
          </div>
          <div
            className={`${styles.statCard} ${activeFilterTag === '尚須訂位' ? styles.statCardActive : ''}`}
            onClick={() => onSelectTag('尚須訂位')}
            title="僅顯示尚須訂位項目"
          >
            <div className={styles.statVal} style={{ color: 'hsl(var(--sunset))' }}>
              {stats.pending}
            </div>
            <div className={styles.statLabel}>尚須訂位</div>
          </div>
          <div
            className={`${styles.statCard} ${activeFilterTag === '須尋找' ? styles.statCardActive : ''}`}
            onClick={() => onSelectTag('須尋找')}
            title="僅顯示須尋找項目"
          >
            <div className={styles.statVal} style={{ color: 'hsl(var(--amber))' }}>
              {stats.search}
            </div>
            <div className={styles.statLabel}>須尋找</div>
          </div>
          {currentUser?.username === 'vada' && totalCost && (totalCost.eur > 0 || totalCost.twd > 0 || totalCost.usd > 0) && (
            <div
              className={`${styles.statCard} ${styles.statCardCost}`}
              style={{ cursor: 'default' }}
              title="總預算花費估算"
            >
              <div className={styles.statVal} style={{ color: 'hsl(var(--aurora))', fontSize: '0.9rem' }}>
                {[
                  totalCost.eur > 0 ? `€${totalCost.eur}` : '',
                  totalCost.usd > 0 ? `$${totalCost.usd}` : '',
                  totalCost.twd > 0 ? `NT$${totalCost.twd}` : '',
                ].filter(Boolean).join(' + ')}
              </div>
              <div className={styles.statLabel}>總預算估算</div>
            </div>
          )}
        </div>
      </div>

      {/* Inline Trip Info Editor Modal */}
      {isEditing && (
        <div className={styles.modalOverlay} onClick={() => setIsEditing(false)}>
          <div
            className={`${styles.modalCard} glass`}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className={styles.modalHeader}>編輯旅程基本資訊</h3>

            {error && <div className={styles.errorAlert}>{error}</div>}

            <form onSubmit={handleSave} className={styles.modalForm}>
              <div className={styles.formField}>
                <label htmlFor="tripTitle">旅程標題 *</label>
                <input
                  type="text"
                  id="tripTitle"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={styles.modalInput}
                  required
                />
              </div>

              <div className={styles.formField}>
                <label htmlFor="coverImage">首頁背景圖片 URL</label>
                <input
                  type="url"
                  id="coverImage"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className={styles.modalInput}
                />
              </div>

              <div className={styles.formField}>
                <label htmlFor="tripSummary">旅程簡介</label>
                <textarea
                  id="tripSummary"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="輸入簡短的旅遊簡介..."
                  className={`${styles.modalInput} ${styles.modalTextarea}`}
                />
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className={`${styles.modalBtn} ${styles.cancelBtn}`}
                  disabled={loading}
                >
                  取消
                </button>
                <button
                  type="submit"
                  className={`${styles.modalBtn} ${styles.saveBtn}`}
                  disabled={loading}
                >
                  {loading ? '儲存中...' : '儲存變更'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
