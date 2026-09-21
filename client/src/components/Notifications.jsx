import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const { socket } = useAuth();

  const refresh = async () => {
    const { data } = await api.get('/notifications');
    setItems(data);
  };

  useEffect(() => { refresh(); }, []);

  // Listen directly on the Socket channel for realtime notifications
  useEffect(() => {
    if (socket) {
      const handleNotif = (newNotif) => {
        setItems((prev) => [newNotif, ...prev]);
      };
      socket.on('notification', handleNotif);
      return () => socket.off('notification', handleNotif);
    }
  }, [socket]);

  const unread = items.filter((n) => !n.read).length;
  
  const handleToggle = () => {
    if (!open && unread > 0) {
      setItems((prev) => prev.map((n) => ({ ...n, read: 1 })));
      api.post('/notifications/read-all').catch(err => console.error('Failed to mark notifications read', err));
    }
    setOpen(!open);
  };

  return (
    <div className="relative">
      <button onClick={handleToggle} className="relative">
        <span className="inline-block w-5 h-5">🔔</span>
        {unread > 0 && <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] px-1 rounded">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded shadow-lg z-50">
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 && <div className="p-3 text-sm text-gray-500">No notifications</div>}
            {items.map((n) => (
              <div key={n.id} className={`p-3 border-b last:border-0 ${!n.read ? 'bg-blue-50/50' : ''}`}>
                <div className="text-sm">{n.message}</div>
                <div className="text-xs text-gray-500">{new Date(n.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}