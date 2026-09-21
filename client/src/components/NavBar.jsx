import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import Notifications from './Notifications';
import { getAvatarUrl } from '../utils/avatar';

export default function NavBar() {
  const { user, logout } = useAuth();
  return (
    <div className="w-full bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40">
      <div className="w-full max-w-[2200px] 2xl:max-w-[98%] mx-auto px-4 md:px-8 py-3 flex items-center justify-between">
        <div className="text-lg font-bold text-blue-700 truncate min-w-0 flex-shrink pr-4"><Link to={user?.role === 'Manager' ? '/manager/dashboard' : '/employee/dashboard'}>HR Dashboard</Link></div>
        <div className="flex items-center gap-4">
          <Notifications />
          {user && (
            <div className="text-sm text-gray-700 flex items-center gap-2">
              <img 
                src={getAvatarUrl(user?.name, user?.profileUrl || user?.profile_url)} 
                alt="avatar" 
                className="w-8 h-8 rounded-full border shadow-sm"
              />
              <Link to={user?.role === 'Manager' ? '/manager/dashboard' : '/employee/dashboard'} className="font-medium hover:text-blue-600 transition-colors">{user.name}</Link>
              <span className="mx-2">•</span>
              <span className="uppercase text-xs bg-gray-100 px-2 py-1 rounded">{user.role}</span>
              <button onClick={logout} className="text-sm text-red-600 hover:text-red-700 ml-4">Logout</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}