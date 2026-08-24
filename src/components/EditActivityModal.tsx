'use client';

import React, { useState, useEffect } from 'react';
import styles from '@/styles/dashboard.module.css';

interface ActivityData {
  id?: string;
  dayId: string;
  time: string;
  title: string;
  locationName: string;
  bookingUrl: string;
  bookingTag: string;
  description: string;
  category: string;
}

interface EditActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  activity: any | null; // Null means we are adding a new activity
  dayId: string;
  onSave: (data: ActivityData) => Promise<void>;
}

export default function EditActivityModal({
  isOpen,
  onClose,
  activity,
  dayId,
  onSave,
}: EditActivityModalProps) {
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [locationName, setLocationName] = useState('');
  const [bookingUrl, setBookingUrl] = useState('');
  const [bookingTag, setBookingTag] = useState('尚須訂位');
  const [category, setCategory] = useState('sightseeing');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (activity) {
      setTitle(activity.title || '');
      setTime(activity.time || '');
      setLocationName(activity.locationName || '');
      setBookingUrl(activity.bookingUrl || '');
      setBookingTag(activity.bookingTag || '尚須訂位');
      setCategory(activity.category || 'sightseeing');
      setDescription(activity.description || '');
    } else {
      setTitle('');
      setTime('');
      setLocationName('');
      setBookingUrl('');
      setBookingTag('尚須訂位');
      setCategory('sightseeing');
      setDescription('');
    }
    setError('');
  }, [activity, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('標題為必填欄位');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await onSave({
        id: activity?.id,
        dayId: activity?.dayId || dayId,
        title: title.trim(),
        time: time.trim(),
        locationName: locationName.trim(),
        bookingUrl: bookingUrl.trim(),
        bookingTag,
        category,
        description: description.trim(),
      });
      onClose();
    } catch (err: any) {
      setError(err.message || '儲存失敗，請稍後再試');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={`${styles.modalCard} glass`}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className={styles.modalHeader}>
          {activity ? '編輯行程活動' : '新增行程活動'}
        </h3>

        {error && <div className={styles.errorAlert}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.formField}>
            <label htmlFor="title">活動標題 *</label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：羅瓦涅米哈士奇雪橇自駕"
              className={styles.modalInput}
              required
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formField}>
              <label htmlFor="time">時間 / 時段</label>
              <input
                type="text"
                id="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="例如：10:00 - 12:00"
                className={styles.modalInput}
              />
            </div>

            <div className={styles.formField}>
              <label htmlFor="category">行程類別</label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={styles.modalSelect}
              >
                <option value="sightseeing">景點/活動 (Activity)</option>
                <option value="lunch">美食餐廳 - 午餐 (Lunch)</option>
                <option value="dinner">美食餐廳 - 晚餐 (Dinner)</option>
                <option value="hotel">飯店/住宿 (Hotel)</option>
                <option value="tour">包套行程 (Package Tour)</option>
              </select>
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formField}>
              <label htmlFor="bookingTag">訂位狀態</label>
              <select
                id="bookingTag"
                value={bookingTag}
                onChange={(e) => setBookingTag(e.target.value)}
                className={styles.modalSelect}
              >
                <option value="尚須訂位">尚須訂位 (Pending)</option>
                <option value="已訂位">已訂位 (Reserved)</option>
                <option value="已付款">已付款 (Paid)</option>
                <option value="須尋找">須尋找 (Need to search)</option>
              </select>
            </div>

            <div className={styles.formField}>
              <label htmlFor="locationName">地點名稱 (地圖定位)</label>
              <input
                type="text"
                id="locationName"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="例如：Santa Claus Village"
                className={styles.modalInput}
              />
            </div>
          </div>

          <div className={styles.formField}>
            <label htmlFor="bookingUrl">訂位 / 行程超連結 (KKday, GetYourGuide...)</label>
            <input
              type="url"
              id="bookingUrl"
              value={bookingUrl}
              onChange={(e) => setBookingUrl(e.target.value)}
              placeholder="https://..."
              className={styles.modalInput}
            />
          </div>

          <div className={styles.formField}>
            <label htmlFor="description">活動備忘 / 筆記</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="輸入班機資訊、確認號碼或是活動備忘..."
              className={`${styles.modalInput} ${styles.modalTextarea}`}
            />
          </div>

          <div className={styles.modalActions}>
            <button
              type="button"
              onClick={onClose}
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
              {loading ? '儲存中...' : '儲存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
