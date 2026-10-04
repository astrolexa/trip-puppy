'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from '@/styles/dashboard.module.css';
import TripBanner from '@/components/TripBanner';
import DayColumn from '@/components/DayColumn';
import MapSidebar from '@/components/MapSidebar';
import EditActivityModal from '@/components/EditActivityModal';
import ActivityCard, { detectCategory } from '@/components/ActivityCard';
import DownloadModal from '@/components/DownloadModal';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';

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

  // New states for enhancements
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');
  const [themeColor, setThemeColor] = useState<'aurora' | 'pikachu' | 'teal'>('aurora');
  const [avatar, setAvatar] = useState('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/25.gif');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'timeline' | 'restaurants' | 'tours' | 'hotels'>('timeline');
  const [selectedDayMobile, setSelectedDayMobile] = useState<number>(1);
  const [isMobile, setIsMobile] = useState(false);
  const [currentTime, setCurrentTime] = useState('12:00');
  const [showCost, setShowCost] = useState(false);

  // Download State
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);

  // Load configuration from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('trip-show-cost');
    if (saved !== null) {
      setShowCost(saved === 'true');
    }
  }, []);

  const toggleShowCost = () => {
    const nextVal = !showCost;
    setShowCost(nextVal);
    localStorage.setItem('trip-show-cost', String(nextVal));
  };

  const calculateOverallTotalCost = () => {
    let eur = 0;
    let twd = 0;
    let usd = 0;
    days.forEach((day: any) => {
      if (day.activities) {
        day.activities.forEach((act: any) => {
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
      }
    });
    return { eur, twd, usd };
  };

  const totalCost = calculateOverallTotalCost();

  const router = useRouter();

  // Preset avatar choices (PokeAPI Showdown Animated GIFs)
  const avatarPresets = [
    { name: 'Pikachu', url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/25.gif' },
    { name: 'Eevee', url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/133.gif' },
    { name: 'Snorlax', url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/143.gif' },
    { name: 'Pokéball', url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png' },
  ];

  // Load configuration from local storage on mount
  useEffect(() => {
    const storedMode = localStorage.getItem('trip-theme-mode') || 'dark';
    const storedColor = localStorage.getItem('trip-theme-color') || 'aurora';
    const storedAvatar = localStorage.getItem('trip-user-avatar') || 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/25.gif';

    setThemeMode(storedMode as any);
    setThemeColor(storedColor as any);
    setAvatar(storedAvatar);

    document.documentElement.className = `${storedMode === 'light' ? 'light-theme' : ''} theme-${storedColor}`;

    // Setup window resize listener
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    // Initial time update and set interval clock running
    updateTime();
    const clockTimer = setInterval(updateTime, 10000);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearInterval(clockTimer);
    };
  }, []);

  // Jump to specific day navigation
  const handleDayClick = (dayNumber: number) => {
    setSelectedDayMobile(dayNumber);
    
    // Smooth scroll the timeline container horizontally to target column
    const element = document.getElementById(`day-column-${dayNumber}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  };

  // Scroll sync handler for mobile swipe
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    
    // Find which day-column is closest to the center of container viewport
    const columns = container.querySelectorAll('[id^="day-column-"]');
    let closestDayNumber = selectedDayMobile;
    let minDistance = Infinity;
    
    columns.forEach(col => {
      const rect = col.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const distance = Math.abs(
        (rect.left + rect.width / 2) - (containerRect.left + containerRect.width / 2)
      );
      if (distance < minDistance) {
        minDistance = distance;
        const idAttr = col.getAttribute('id') || '';
        const match = idAttr.match(/day-column-(\d+)/);
        if (match) {
          closestDayNumber = parseInt(match[1], 10);
        }
      }
    });
    
    if (closestDayNumber !== selectedDayMobile) {
      setSelectedDayMobile(closestDayNumber);
    }
  };

  // Update current time string (HH:MM)
  const updateTime = () => {
    const now = new Date();
    const formatted = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setCurrentTime(formatted);
  };

  // Toggle dark/light theme
  const toggleThemeMode = () => {
    const newMode = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(newMode);
    localStorage.setItem('trip-theme-mode', newMode);
    document.documentElement.className = `${newMode === 'light' ? 'light-theme' : ''} theme-${themeColor}`;
  };

  // Change primary color theme
  const changeThemeColor = async (color: 'aurora' | 'pikachu' | 'teal') => {
    setThemeColor(color);
    localStorage.setItem('trip-theme-color', color);
    document.documentElement.className = `${themeMode === 'light' ? 'light-theme' : ''} theme-${color}`;

    try {
      await fetch('/api/user', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeColor: color }),
      });
    } catch (err) {
      console.error('Failed to sync theme color to DB:', err);
    }
  };

  // Change avatar URL
  const changeAvatar = async (url: string) => {
    setAvatar(url);
    localStorage.setItem('trip-user-avatar', url);

    try {
      await fetch('/api/user', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar: url }),
      });
    } catch (err) {
      console.error('Failed to sync avatar to DB:', err);
    }
  };

  // Load Session and Itinerary
  const fetchData = async () => {
    try {
      const sessionRes = await fetch('/api/auth/session');
      if (!sessionRes.ok) {
        router.push('/login');
        return;
      }
      const sessionData = await sessionRes.json();
      const user = sessionData.user;
      setCurrentUser(user);

      // Restore preferences from database if set
      if (user.avatar) {
        let avatarUrl = user.avatar;
        if (avatarUrl.includes('/pokemon/25.png') || avatarUrl.includes('icons8.com')) {
          avatarUrl = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/25.gif';
          fetch('/api/user', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ avatar: avatarUrl }),
          }).catch(console.error);
        } else if (avatarUrl.includes('/pokemon/133.png')) {
          avatarUrl = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/133.gif';
          fetch('/api/user', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ avatar: avatarUrl }),
          }).catch(console.error);
        } else if (avatarUrl.includes('/pokemon/143.png')) {
          avatarUrl = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/143.gif';
          fetch('/api/user', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ avatar: avatarUrl }),
          }).catch(console.error);
        }
        setAvatar(avatarUrl);
        localStorage.setItem('trip-user-avatar', avatarUrl);
      }
      if (user.themeColor) {
        setThemeColor(user.themeColor);
        localStorage.setItem('trip-theme-color', user.themeColor);
        const mode = localStorage.getItem('trip-theme-mode') || 'dark';
        document.documentElement.className = `${mode === 'light' ? 'light-theme' : ''} theme-${user.themeColor}`;
      }

      const itineraryRes = await fetch('/api/itinerary');
      if (!itineraryRes.ok) {
        throw new Error('Failed to load itinerary');
      }
      const tripData = await itineraryRes.json();

      setTrip(tripData);
      const daysList = tripData.days || [];
      setDays(daysList);

      // Auto-focus on actual today's day number if matches
      const today = new Date();
      const matchedDay = daysList.find((d: any) => {
        const date = new Date(d.date);
        return date.getFullYear() === today.getFullYear() && 
               date.getMonth() === today.getMonth() && 
               date.getDate() === today.getDate();
      });
      if (matchedDay) {
        setSelectedDayMobile(matchedDay.dayNumber);
      }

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
        else pending++;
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

  const handleAddActivityClick = (dayId: string, initialTime?: string) => {
    setModalDayId(dayId);
    setModalActivity(initialTime ? { time: initialTime } : null);
    setIsModalOpen(true);
  };

  const handleEditActivityClick = (activity: any) => {
    setModalActivity(activity);
    setModalDayId(activity.dayId);
    setIsModalOpen(true);
    setSelectedActivity(null);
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

    await fetchData();

    if (isEditing && selectedActivity?.id === activityData.id) {
      setSelectedActivity(data.activity);
    }
  };

  const handleQuickAddNote = async (dayId: string, time: string, note: string) => {
    try {
      const res = await fetch(`/api/itinerary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dayId,
          title: note,
          time,
          category: 'memo',
          bookingTag: '',
          locationName: '',
          bookingUrl: '',
          description: '',
          cost: null,
          currency: 'EUR'
        })
      });
      if (res.ok) {
        fetchData();
      } else {
        alert('新增備註失敗');
      }
    } catch (err) {
      console.error(err);
      alert('新增備註失敗');
    }
  };

  const handleDownloadAction = async (selectedDaysNum: number[], type: 'pdf' | 'image' | 'excel') => {
    // Filter days to download
    const daysToDownload = days.filter(d => selectedDaysNum.includes(d.dayNumber)).sort((a,b) => a.dayNumber - b.dayNumber);
    if (daysToDownload.length === 0) return;

    if (type === 'excel') {
      const excelData: any[] = [];
      daysToDownload.forEach(day => {
        // Sort activities by time
        const sortedActs = [...day.activities].sort((a, b) => {
          if (!a.time) return 1;
          if (!b.time) return -1;
          return a.time.localeCompare(b.time);
        });

        sortedActs.forEach(act => {
          excelData.push({
            '天數 (Day)': `Day ${day.dayNumber}`,
            '日期 (Date)': new Date(day.date).toLocaleDateString('zh-TW'),
            '時間 (Time)': act.time || '未定',
            '活動標題 (Title)': act.title,
            '地點 (Location)': act.locationName || '',
            '花費 (Cost)': act.cost ? `${act.currency} ${act.cost}` : '',
            '訂位狀態 (Status)': act.bookingTag || '',
            '備註 (Notes)': act.description || ''
          });
        });
      });

      const worksheet = XLSX.utils.json_to_sheet(excelData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "行程表");
      XLSX.writeFile(workbook, `trip_puppy_itinerary.xlsx`);
      return;
    }

    if (type === 'image' || type === 'pdf') {
      // Create a temporary hidden container to render cards at full width to capture without overlap
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.top = '-9999px';
      container.style.left = '-9999px';
      container.style.width = '1200px'; // Give it a fixed wide width for clear rendering
      container.style.backgroundColor = '#0b1021';
      container.style.display = 'flex';
      container.style.flexDirection = 'column';
      container.style.gap = '20px';
      container.style.padding = '40px';
      document.body.appendChild(container);

      // Copy the HTML of the selected Day Columns
      daysToDownload.forEach(day => {
        const originalCol = document.getElementById(`day-column-${day.dayNumber}`);
        if (originalCol) {
          const clone = originalCol.cloneNode(true) as HTMLElement;
          // Clean up clone styles for better flat rendering
          clone.style.width = '100%';
          clone.style.minWidth = '100%';
          clone.style.maxWidth = '100%';
          clone.style.height = 'auto';
          clone.style.overflow = 'visible';

          // Force cards to expand and stack relatively instead of overlapping absolutely
          const cardWrappers = clone.querySelectorAll('[class*="absoluteCardWrapper"]');
          cardWrappers.forEach(w => {
            const el = w as HTMLElement;
            el.style.position = 'relative';
            el.style.top = 'auto';
            el.style.left = 'auto';
            el.style.height = 'auto';
            el.style.width = '100%';
            el.style.marginBottom = '16px';
            el.style.transform = 'none';
          });

          // Remove compact class so inner contents like location show up, and ensure height is auto
          const innerCards = clone.querySelectorAll('[class*="activityCard"]');
          innerCards.forEach(c => {
            const el = c as HTMLElement;
            el.style.height = 'auto';
            // Use regex to remove compact class to reveal hidden details
            el.className = el.className.replace(/activityCardCompact[^\s]*/g, '');
            const loc = el.querySelector('[class*="cardLocation"]') as HTMLElement;
            if (loc) loc.style.display = 'flex';
            
            // Reveal the description details injected for export
            const details = el.querySelector('.pdf-export-details') as HTMLElement;
            if (details) {
              details.style.display = 'block';
              // Adapt light theme text color for export
              if (document.body.classList.contains('light-theme')) {
                details.style.color = '#4a5568';
              }
            }
          });

          // Hide hour grids and live indicators because absolute positioning is removed
          const gridsToHide = clone.querySelectorAll('[class*="hourRow"], [class*="liveAvatar"], [class*="timelineGapBreak"]');
          gridsToHide.forEach(g => {
            (g as HTMLElement).style.display = 'none';
          });

          const gridContainers = clone.querySelectorAll('[class*="timelineGrid"]');
          gridContainers.forEach(g => {
            const el = g as HTMLElement;
            el.style.height = 'auto';
            el.style.paddingLeft = '0';
          });

          container.appendChild(clone);
        }
      });

      try {
        if (type === 'image') {
          const canvas = await html2canvas(container, {
            backgroundColor: '#0b1021',
            scale: 2, // Higher quality
            useCORS: true
          });
          const imgData = canvas.toDataURL('image/png');
          const link = document.createElement('a');
          link.href = imgData;
          link.download = `trip_puppy_itinerary.png`;
          link.click();
        } else if (type === 'pdf') {
          const pdf = new jsPDF('p', 'mm', 'a4');
          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = pdf.internal.pageSize.getHeight();
          
          for (let i = 0; i < daysToDownload.length; i++) {
            const day = daysToDownload[i];
            const originalCol = document.getElementById(`day-column-${day.dayNumber}`);
            if (originalCol) {
              const singleContainer = document.createElement('div');
              singleContainer.style.position = 'absolute';
              singleContainer.style.top = '-9999px';
              singleContainer.style.left = '-9999px';
              singleContainer.style.width = '800px';
              singleContainer.style.padding = '20px';
              singleContainer.style.backgroundColor = '#0b1021';
              
              const clone = originalCol.cloneNode(true) as HTMLElement;
              clone.style.width = '100%';
              clone.style.height = 'auto';
              clone.style.overflow = 'visible';
              singleContainer.appendChild(clone);
              document.body.appendChild(singleContainer);

              const canvas = await html2canvas(singleContainer, { backgroundColor: '#0b1021', scale: 2, useCORS: true });
              const imgData = canvas.toDataURL('image/png');
              const imgProps = pdf.getImageProperties(imgData);
              const margin = 10;
              const printWidth = pdfWidth - (margin * 2);
              const printHeight = (imgProps.height * printWidth) / imgProps.width;
              
              if (i > 0) pdf.addPage();
              
              // If it's too tall for one A4, just scale it to fit or let it overflow (usually we fit to width)
              pdf.addImage(imgData, 'PNG', margin, margin, printWidth, printHeight);
              
              document.body.removeChild(singleContainer);
            }
          }
          pdf.save(`trip_puppy_itinerary.pdf`);
        }
      } catch (err) {
        console.error("Generate error", err);
        alert("產生檔案時發生錯誤");
      } finally {
        document.body.removeChild(container);
      }
    }
  };

  const handleUpdateActivityTime = async (activityId: string, newTime: string) => {
    try {
      // Find the activity in our local days state
      let foundActivity: any = null;
      for (const day of days) {
        const act = day.activities.find((a: any) => a.id === activityId);
        if (act) {
          foundActivity = act;
          break;
        }
      }

      if (!foundActivity) {
        throw new Error('找不到該活動');
      }

      const res = await fetch(`/api/itinerary/${activityId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...foundActivity,
          time: newTime,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '更新時間失敗');
      }

      await fetchData();

      if (selectedActivity?.id === activityId) {
        setSelectedActivity(data.activity);
      }
    } catch (err: any) {
      alert(err.message || '更新時間失敗，請檢查網路與權限');
    }
  };

  // Filter items in horizontal columns when tag filter is selected
  const getFilteredDays = () => {
    if (!filterTag) return days;
    return days.map(day => ({
      ...day,
      activities: day.activities.filter((act: any) => act.bookingTag === filterTag)
    }));
  };

  // Compile item arrays for tabular list views
  const getCategorizedItems = (cat: 'restaurant' | 'tour' | 'hotel') => {
    const list: any[] = [];
    days.forEach((day) => {
      day.activities.forEach((act: any) => {
        const detected = detectCategory(act);
        let matches = false;
        if (cat === 'restaurant') {
          matches = detected === 'lunch' || detected === 'dinner';
        } else {
          matches = detected === cat;
        }

        // Apply banner filter tag if present
        if (matches && (!filterTag || act.bookingTag === filterTag)) {
          list.push({
            dayId: day.id,
            dayNumber: day.dayNumber,
            date: day.date,
            activity: act,
          });
        }
      });
    });
    return list;
  };

  // Determine if a specific day is "today"
  const checkIsToday = (dayDate: string | Date) => {
    const today = new Date();
    const d = new Date(dayDate);
    return d.getFullYear() === today.getFullYear() && 
           d.getMonth() === today.getMonth() && 
           d.getDate() === today.getDate();
  };

  // The active live day (with avatar & highlighting) matches selectedDayMobile
  const isDayLiveToday = (day: any) => {
    return day.dayNumber === selectedDayMobile;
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

  const visibleDays = getFilteredDays();

  return (
    <div className={styles.dashboardContainer}>
      {/* Navbar Header */}
      <header className={`${styles.header} glass`}>
        <div className={styles.logo}>
          <span>Trip</span>
          <img src="/logo-puppy.png" className={styles.logoIcon} alt="Logo Puppy" />
          <span>Puppy</span>
        </div>
        <div className={styles.headerActions}>
          {/* Download Buttons */}
          <button onClick={() => setIsDownloadModalOpen(true)} className={styles.themeToggleBtn} title="下載行程">
            📥 匯出行程
          </button>

          {/* Light/Dark Toggle */}
          <button onClick={toggleThemeMode} className={styles.themeToggleBtn}>
            {themeMode === 'dark' ? '☀️ 淺色' : '🌙 深色'}
          </button>

          {/* Show/Hide Cost Toggle */}
          <button onClick={toggleShowCost} className={styles.themeToggleBtn} title={showCost ? '隱藏金額' : '顯示金額'}>
            {showCost ? '🙈 隱藏金額' : '💰 顯示金額'}
          </button>

          {/* User Profile Avatar Trigger */}
          <button onClick={() => setIsSettingsOpen(true)} className={styles.userAvatarBtn} title="個人設定與主題">
            <img src={avatar} className={styles.userAvatarImg} alt="User Avatar" />
          </button>

          <div className={styles.userInfo}>
            <span className={styles.userIndicator} />
            <span style={{ fontWeight: 600 }}>{currentUser?.username}</span>
            <span style={{ color: '#718096' }}>編輯者</span>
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
        onSelectTag={(tag) => setFilterTag(filterTag === tag ? null : tag)}
        activeFilterTag={filterTag}
        themeMode={themeMode}
        currentUser={currentUser}
        totalCost={totalCost}
      />

      {/* View Tabs & Mobile navigation */}
      <div className={styles.tabsContainer}>
        <div className={styles.tabsList}>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`${styles.tabBtn} ${activeTab === 'timeline' ? styles.tabBtnActive : ''}`}
          >
            📅 時間軸檢視
          </button>
          <button
            onClick={() => setActiveTab('restaurants')}
            className={`${styles.tabBtn} ${activeTab === 'restaurants' ? styles.tabBtnActive : ''}`}
          >
            🍽️ 餐廳列表
          </button>
          <button
            onClick={() => setActiveTab('tours')}
            className={`${styles.tabBtn} ${activeTab === 'tours' ? styles.tabBtnActive : ''}`}
          >
            🎟️ 包套行程
          </button>
          <button
            onClick={() => setActiveTab('hotels')}
            className={`${styles.tabBtn} ${activeTab === 'hotels' ? styles.tabBtnActive : ''}`}
          >
            🏨 飯店住宿
          </button>
        </div>

        {activeTab === 'timeline' && (
          <div className={styles.switchContainer}>
            <button
              onClick={updateTime}
              style={{
                background: 'rgba(255, 222, 0, 0.2)',
                border: '1px solid rgba(255, 222, 0, 0.4)',
                color: '#ffde00',
                padding: '4px 10px',
                borderRadius: '12px',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                marginRight: '8px'
              }}
            >
              🔄 重整時間
            </button>
            <span>模擬北極圈時間: {currentTime}</span>
          </div>
        )}
      </div>

      {/* Day Picker Jump Strip (Always visible for easy navigation) */}
      {activeTab === 'timeline' && (
        <div className={styles.mobileDaySelector} style={{ display: 'flex' }}>
          {days.map((day) => (
            <button
              key={day.id}
              className={`${styles.mobileDayTab} ${selectedDayMobile === day.dayNumber ? styles.mobileDayTabActive : ''}`}
              onClick={() => handleDayClick(day.dayNumber)}
            >
              Day {day.dayNumber}
            </button>
          ))}
        </div>
      )}

      {/* Main Content Layout */}
      <main className={styles.mainLayout}>
        {activeTab === 'timeline' ? (
          /* Horizontal Calendar Columns */
          <div
            className={styles.timelineContainer}
            onScroll={isMobile ? handleScroll : undefined}
          >
            {visibleDays.map((day: any) => (
              <DayColumn
                key={day.id}
                day={day}
                selectedActivityId={selectedActivity?.id || null}
                onSelectActivity={handleSelectActivity}
                onAddActivityClick={handleAddActivityClick}
                isToday={isDayLiveToday(day)}
                currentTime={currentTime}
                avatarUrl={avatar}
                onUpdateActivityTime={handleUpdateActivityTime}
                onQuickAddNote={handleQuickAddNote}
                showCost={showCost}
                currentUser={currentUser}
              />
            ))}
          </div>
        ) : (
          /* Categorized Vertical List Views */
          <div className={styles.categoryListView}>
            {getCategorizedItems(activeTab === 'restaurants' ? 'restaurant' : activeTab === 'tours' ? 'tour' : 'hotel').length === 0 ? (
              <div style={{ textAlign: 'center', color: '#718096', padding: '40px', fontStyle: 'italic' }}>
                目前沒有符合此分類的行程卡片
              </div>
            ) : (
              getCategorizedItems(activeTab === 'restaurants' ? 'restaurant' : activeTab === 'tours' ? 'tour' : 'hotel').map((item, idx) => (
                <div key={idx} className={styles.categoryRow}>
                  <div className={styles.categoryDateLabel}>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: 'white' }}>Day {item.dayNumber}</div>
                    <div style={{ fontSize: '0.75rem', color: '#a0aec0', marginTop: '4px' }}>
                      {new Date(item.date).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric', weekday: 'short' })}
                    </div>
                  </div>
                  <div style={{ width: '100%' }}>
                    <ActivityCard
                      activity={item.activity}
                      isActive={selectedActivity?.id === item.activity.id}
                      onClick={() => handleSelectActivity(item.activity)}
                      showCost={showCost}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Modal Details / Maps */}
        {selectedActivity && (
          <MapSidebar
            activity={selectedActivity}
            onClose={() => setSelectedActivity(null)}
            onEdit={handleEditActivityClick}
            onDelete={handleDeleteActivity}
          />
        )}
      </main>

      {/* Profile & Theme Settings Modal */}
      {isSettingsOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsSettingsOpen(false)}>
          <div className={`${styles.modalCard} glass`} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.modalHeader}>個人偏好與主題設定</h3>

            <div className={styles.modalForm}>
              {/* Select Preset Avatars */}
              <div className={styles.formField}>
                <label>選擇帳號頭貼 (頭像顯示在右上角)</label>
                <div className={styles.avatarOptionGrid}>
                  {avatarPresets.map((preset) => (
                    <div
                      key={preset.name}
                      onClick={() => changeAvatar(preset.url)}
                      className={`${styles.avatarOption} ${avatar === preset.url ? styles.avatarOptionActive : ''}`}
                    >
                      <img src={preset.url} className={styles.avatarOptionImg} alt={preset.name} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Custom Avatar URL */}
              <div className={styles.formField}>
                <label htmlFor="customAvatar">或是輸入自訂頭貼圖片 URL</label>
                <input
                  type="url"
                  id="customAvatar"
                  value={avatar}
                  onChange={(e) => changeAvatar(e.target.value)}
                  className={styles.modalInput}
                  placeholder="https://..."
                />
              </div>

              {/* Accent Color Chooser */}
              <div className={styles.formField}>
                <label>選擇主題色 Accent Color</label>
                <div className={styles.themeColorPicker}>
                  <button
                    onClick={() => changeThemeColor('aurora')}
                    className={`${styles.themeColorBtn} ${styles.themeAurora} ${themeColor === 'aurora' ? styles.themeColorBtnActive : ''}`}
                  >
                    極光藍綠 (Aurora)
                  </button>
                  <button
                    onClick={() => changeThemeColor('pikachu')}
                    className={`${styles.themeColorBtn} ${styles.themePikachu} ${themeColor === 'pikachu' ? styles.themeColorBtnActive : ''}`}
                  >
                    皮卡丘黃 (Pikachu)
                  </button>
                  <button
                    onClick={() => changeThemeColor('teal')}
                    className={`${styles.themeColorBtn} ${styles.themeTeal} ${themeColor === 'teal' ? styles.themeColorBtnActive : ''}`}
                  >
                    優雅藍綠 (Teal)
                  </button>
                </div>
              </div>
            </div>

            <div className={styles.modalActions}>
              <button onClick={() => setIsSettingsOpen(false)} className={`${styles.modalBtn} ${styles.saveBtn}`}>
                關閉設定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Download Modal */}
      <DownloadModal 
        isOpen={isDownloadModalOpen} 
        onClose={() => setIsDownloadModalOpen(false)} 
        days={days} 
        onDownload={handleDownloadAction} 
      />

      {/* Add / Edit Activity Form Modal */}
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
