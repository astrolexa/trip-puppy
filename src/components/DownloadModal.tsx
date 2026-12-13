'use client';

import React, { useState } from 'react';
import styles from '@/styles/dashboard.module.css';

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  days: any[];
  onDownload: (selectedDays: number[], type: 'pdf' | 'image' | 'excel') => void;
}

export default function DownloadModal({ isOpen, onClose, days, onDownload }: DownloadModalProps) {
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [downloadType, setDownloadType] = useState<'pdf' | 'image' | 'excel'>('pdf');

  if (!isOpen) return null;

  const handleToggleDay = (dayNum: number) => {
    setSelectedDays(prev => 
      prev.includes(dayNum) 
        ? prev.filter(d => d !== dayNum)
        : [...prev, dayNum]
    );
  };

  const handleSelectAll = () => {
    if (selectedDays.length === days.length) {
      setSelectedDays([]);
    } else {
      setSelectedDays(days.map(d => d.dayNumber));
    }
  };

  const handleDownload = () => {
    if (selectedDays.length === 0) {
      alert("請選擇至少一天！");
      return;
    }
    onDownload(selectedDays, downloadType);
    onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalCard} onClick={e => e.stopPropagation()}>
        <h3 className={styles.modalHeader}>選擇下載內容</h3>
        
        <div className={styles.modalForm}>
          <div className={styles.formField}>
            <label>下載格式</label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <label>
                <input type="radio" checked={downloadType === 'pdf'} onChange={() => setDownloadType('pdf')} /> PDF (多頁A4)
              </label>
              <label>
                <input type="radio" checked={downloadType === 'image'} onChange={() => setDownloadType('image')} /> 長條行程卡圖片
              </label>
              <label>
                <input type="radio" checked={downloadType === 'excel'} onChange={() => setDownloadType('excel')} /> Excel 表格
              </label>
            </div>
          </div>

          <div className={styles.formField}>
            <label>選擇要下載的天數</label>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', color: 'hsl(var(--muted))' }}>可選取特定天數組合下載</span>
              <button onClick={handleSelectAll} style={{ background: 'none', border: 'none', color: 'hsl(var(--accent))', cursor: 'pointer', fontSize: '0.85rem' }}>
                {selectedDays.length === days.length ? '取消全選' : '全選'}
              </button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: '10px', maxHeight: '200px', overflowY: 'auto' }}>
              {days.map(day => (
                <label key={day.id} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px', background: 'rgba(var(--fg-rgb), 0.05)', borderRadius: '6px', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={selectedDays.includes(day.dayNumber)}
                    onChange={() => handleToggleDay(day.dayNumber)}
                  />
                  Day {day.dayNumber}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.modalActions}>
          <button onClick={onClose} className={styles.modalBtn} style={{ background: 'rgba(var(--fg-rgb), 0.1)' }}>取消</button>
          <button onClick={handleDownload} className={`${styles.modalBtn} ${styles.saveBtn}`}>確認下載</button>
        </div>
      </div>
    </div>
  );
}
