import React from 'react';
import { Compass, Home, Library, Search, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const MobileNav: React.FC = () => {
  const { user } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center min-h-[48px] text-[10px] font-medium transition-colors ${
      isActive ? 'text-violet-400' : 'text-[#9893AC]'
    }`;

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0D0B14]/95 backdrop-blur-xl border-t border-white/8 pb-safe"
    >
      <div className="grid grid-cols-5 h-14 items-center">
        <NavLink to="/" end className={linkClass}>
          <Home className="w-5 h-5 mb-0.5" />
          Home
        </NavLink>
        <NavLink to="/explore" className={linkClass}>
          <Compass className="w-5 h-5 mb-0.5" />
          Explore
        </NavLink>
        <NavLink to="/search" className={linkClass}>
          <Search className="w-5 h-5 mb-0.5" />
          Search
        </NavLink>
        <NavLink to="/library" className={linkClass}>
          <Library className="w-5 h-5 mb-0.5" />
          Library
        </NavLink>
        <NavLink to={user ? '/profile' : '/login'} className={linkClass}>
          <User className="w-5 h-5 mb-0.5" />
          {user ? 'Profile' : 'Sign In'}
        </NavLink>
      </div>
    </nav>
  );
};
