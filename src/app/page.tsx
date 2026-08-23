'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from '@/styles/dashboard.module.css';
import TripBanner from '@/components/TripBanner';
import DayColumn from '@/components/DayColumn';
import MapSidebar from '@/components/MapSidebar';
import EditActivityModal from '@/components/EditActivityModal';

export default function DashboardPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [trip, setTrip] = useState<any>(null);
  const [days, setDays] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedActivity, setSelectedActivity] = useState<any>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalDayId, setModalDayId] = useState('');
  const [modalActivity, setModalActivity] = useState<any | null>(null);

  const router = useRouter();

  // Load Session and Itinerary
  const fetchData = async () => {
    try {
      // 1. Verify Authentication
      const sessionRes = await fetch('/api/auth/session');
      if (!sessionRes.ok) {
        router.push('/login');
        return;
      }
      const sessionData = await sessionRes.json();
      setCurrentUser(sessionData.user);

      // 2. Fetch Itinerary Details
      const itineraryRes = await fetch('/api/itinerary');
      if (!itineraryRes.ok) {
        throw new Error('Failed to load itinerary');
      }
      const tripData = await itineraryRes.json();

      setTrip(tripData);
      setDays(tripData.days || []);

      // If we already have a selected activity, refresh its reference from the newly loaded data
      if (selectedActivity) {
        let found = false;
        for (const day of tripData.days || []) {
          const matched = day.activities.find((a: any) => a.id === selectedActivity.id);
          if (matched) {
            setSelectedActivity(matched);
            found = true;
            break;
          }
        }
        if (!found) setSelectedActivity(null);
      }
    } catch (error) {
      console.error('Error loading page data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [router]);

  // Calculations for Trip Banner Statistics
  const getBannerStats = () => {
    let total = 0;
    let reserved = 0;
    let paid = 0;
    let pending = 0;
    let search = 0;

    days.forEach((day) => {
      day.activities.forEach((act: any) => {
        total++;
        if (act.bookingTag === '已訂位') reserved++;
        else if (act.bookingTag === '已付款') paid++;
        else if (act.bookingTag === '尚須訂位') pending++;
        else if (act.bookingTag === '須尋找') search++;
        else pending++; // default fallback
      });
    });

    return { total, reserved, paid, pending, search };
  };

  // Handlers
  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        router.push('/login');
      }
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleSelectActivity = (activity: any) => {
    setSelectedActivity(activity);
  };

  const handleAddActivityClick = (dayId: string) => {
    setModalDayId(dayId);
    setModalActivity(null);
    setIsModalOpen(true);
  };

  const handleEditActivityClick = (activity: any) => {
    setModalActivity(activity);
    setModalDayId(activity.dayId);
    setIsModalOpen(true);
  };

  const handleDeleteActivity = async (activityId: string) => {
    try {
      const res = await fetch(`/api/itinerary/${activityId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || '刪除失敗');
      }

      // Re-fetch data
      await fetchData();
      if (selectedActivity?.id === activityId) {
        setSelectedActivity(null);
      }
    } catch (err: any) {
      alert(err.message || '刪除失敗，請檢查權限');
    }
  };

  const handleSaveActivity = async (activityData: any) => {
    const isEditing = !!activityData.id;
    const url = isEditing
      ? `/api/itinerary/${activityData.id}`
      : '/api/itinerary';
    const method = isEditing ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activityData),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || '儲存失敗');
    }

    // Refresh state
    await fetchData();

    // If we just edited, update selected panel activity focus
    if (isEditing && selectedActivity?.id === activityData.id) {
      setSelectedActivity(data.activity);
    }
  };

  if (loading) {
    return (
      <div className={`${styles.dashboardContainer} aurora-bg`} style={{
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        color: '#fff',
      }}>
        <div className={styles.starryOverlay} />
        <div style={{ textAlign: 'center', zIndex: 10 }}>
          <div style={{
            width: '60px',
            height: '60px',
            border: '4px solid rgba(0, 245, 212, 0.1)',
            borderTopColor: 'hsl(var(--aurora))',
            borderRadius: '50%',
            animation: 'spin 1.2s linear infinite',
            margin: '0 auto 20px auto',
            boxShadow: '0 0 15px rgba(0, 245, 212, 0.2)'
          }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700', letterSpacing: '0.05em' }}>
            正在載入北極之旅...
          </h2>
          <p style={{ color: '#718096', fontSize: '0.9rem', marginTop: '8px' }}>
            載入行程資訊與建立安全連線中
          </p>
        </div>
        <style jsx global>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (!trip) return null;

  return (
    <div className={styles.dashboardContainer}>
      {/* Navbar Header */}
      <header className={`${styles.header} glass`}>
        <div className={styles.logo}>TripPoppy</div>
        <div className={styles.headerActions}>
          <div className={styles.userInfo}>
            <span className={styles.userIndicator} />
            <span style={{ fontWeight: 600 }}>{currentUser?.username}</span>
            <span style={{ color: '#718096' }}>編輯者模式</span>
          </div>
          <button onClick={handleLogout} className={styles.logoutBtn}>
            登出
          </button>
        </div>
      </header>

      {/* Main Banner */}
      <TripBanner
        trip={trip}
        stats={getBannerStats()}
        onUpdate={fetchData}
      />

      {/* Main Content Layout */}
      <main className={styles.mainLayout}>
        {/* Horizontal Calendar Columns */}
        <div className={styles.timelineContainer}>
          {days.map((day) => (
            <DayColumn
              key={day.id}
              day={day}
              selectedActivityId={selectedActivity?.id || null}
              onSelectActivity={handleSelectActivity}
              onAddActivityClick={handleAddActivityClick}
            />
          ))}
        </div>

        {/* Sidebar Details / Maps */}
        {selectedActivity && (
          <MapSidebar
            activity={selectedActivity}
            onClose={() => setSelectedActivity(null)}
            onEdit={handleEditActivityClick}
            onDelete={handleDeleteActivity}
          />
        )}

      </main>

      {/* Edit / Add Activity Modal Dialog */}
      <EditActivityModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        activity={modalActivity}
        dayId={modalDayId}
        onSave={handleSaveActivity}
      />
    </div>
  );
}
