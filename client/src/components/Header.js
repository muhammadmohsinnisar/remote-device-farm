import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Smartphone, Activity, Home, Zap } from 'lucide-react';

const Header = () => {
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <header className="header">
      <div className="header-content">
        <div className="header-logo">
          <div className="logo-icon-wrapper">
            <Smartphone size={32} color="white" />
            <Zap size={16} color="#60a5fa" className="logo-accent" />
          </div>
          <h1>
            Remote Device Farm
          </h1>
        </div>
        
        <nav className="header-nav">
          <Link
            to="/"
            className={isActive('/') ? 'active' : ''}
          >
            <Home size={16} />
            <span>Devices</span>
          </Link>
          
          <Link
            to="/system"
            className={isActive('/system') ? 'active' : ''}
          >
            <Activity size={16} />
            <span>System</span>
          </Link>
        </nav>
      </div>
    </header>
  );
};

export default Header;
