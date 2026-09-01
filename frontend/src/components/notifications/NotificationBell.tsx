import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotificationStore } from '../../store/notificationStore';
import { formatDistanceToNow } from 'date-fns';
import './notifications.css';

export const NotificationBell: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotificationStore();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // WebSocket Connection for real-time notifications
  useEffect(() => {
    let ws: WebSocket | null = null;
    
    const connectWs = async () => {
      try {
        const { notificationApi } = await import('../../services/notificationApi');
        const ticket = await notificationApi.getWsTicket();
        // Determine WS URL based on current protocol/host
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        // In dev, API is usually on 8000
        const host = window.location.hostname === 'localhost' ? 'localhost:8000' : window.location.host;
        const wsUrl = `${protocol}//${host}/notifications/ws?ticket=${ticket}`;
        
        ws = new WebSocket(wsUrl);
        
        ws.onopen = () => {
          console.log('Notification WebSocket connected');
        };
        
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            useNotificationStore.getState().addNotification(data);
          } catch (e) {
            console.error('Error parsing notification WS message', e);
          }
        };
        
        ws.onclose = () => {
          console.log('Notification WebSocket disconnected');
          // Simple reconnect logic could go here
        };
      } catch (err) {
        console.error('Failed to connect to notification WS', err);
      }
    };

    connectWs();
    
    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, []);

  const toggleDropdown = () => setIsOpen(!isOpen);

  const getIconForType = (type: string) => {
    if (type.includes('LOAN')) return '📄';
    if (type.includes('WALLET') || type.includes('PAYMENT')) return '💳';
    if (type.includes('DISBURSEMENT')) return '💸';
    if (type.includes('MATCH')) return '🤝';
    return '🔔';
  };

  const handleNotificationClick = (notification: any) => {
    if (!notification.is_read) {
      markAsRead(notification.id);
    }
    
    setIsOpen(false);
    
    // Navigate based on entity type
    if (notification.entity_type === 'LOAN_APPLICATION') {
      navigate(`/loans`);
    } else if (notification.entity_type === 'WALLET' || notification.entity_type === 'PAYMENT' || notification.entity_type === 'DISBURSEMENT') {
      navigate(`/wallet/transactions`);
    }
  };

  return (
    <div className="notification-bell-container" ref={dropdownRef}>
      <button 
        className={`notification-bell-btn ${isOpen ? 'active' : ''}`}
        onClick={toggleDropdown}
      >
        🔔
        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown">
          <div className="notification-header">
            <h3>Notifications</h3>
            {unreadCount > 0 && (
              <button className="mark-all-read-btn" onClick={() => markAllAsRead()}>
                Mark all as read
              </button>
            )}
          </div>
          
          <div className="notification-list">
            {notifications.length === 0 ? (
              <div className="notification-empty">
                No notifications yet.
              </div>
            ) : (
              notifications.map((notification) => (
                <div 
                  key={notification.id} 
                  className={`notification-item ${!notification.is_read ? 'unread' : ''}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="notification-icon">
                    {getIconForType(notification.type)}
                  </div>
                  <div className="notification-content">
                    <h4 className="notification-title">{notification.title}</h4>
                    <p className="notification-message">{notification.message}</p>
                    <span className="notification-time">
                      {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
