import React, { useState, useEffect } from 'react';
import { API_URL } from '../config';
import './Logo.css';

const Logo = ({ size = 'medium', className = '' }) => {
  const [logoSrc, setLogoSrc] = useState(null);
  const [loading, setLoading] = useState(true);

  // Poll or fetch logo on mount and listen to custom events for live updates
  const fetchLogo = async () => {
    try {
      const res = await fetch(`${API_URL}/settings/logo`);
      const data = await res.json();
      if (data && data.logo) {
        setLogoSrc(data.logo);
      } else {
        setLogoSrc(null);
      }
    } catch (err) {
      console.error('Failed to load logo:', err);
      setLogoSrc(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogo();

    // Listen for branding updates triggered by settings uploads
    const handleBrandingUpdate = () => {
      fetchLogo();
    };

    window.addEventListener('branding-updated', handleBrandingUpdate);
    return () => {
      window.removeEventListener('branding-updated', handleBrandingUpdate);
    };
  }, []);

  if (loading) {
    return <div className={`logo-loading logo-${size}`} />;
  }

  return (
    <div className={`logo-container logo-${size} ${className}`}>
      {logoSrc ? (
        <img
          src={logoSrc}
          alt="Yekatit 12 Hospital Medical College Logo"
          className="hospital-logo-img"
        />
      ) : (
        <svg viewBox="0 0 100 100" className="placeholder-crest" xmlns="http://www.w3.org/2000/svg">
          <defs>
            {/* Create a path for the circular text to follow */}
            <path id="crestTextPath" d="M 10,50 A 40,40 0 1,1 90,50 A 40,40 0 1,1 10,50" />
          </defs>
          
          {/* Outer Ring */}
          <circle cx="50" cy="50" r="48" fill="var(--glass-bg, #f4f9f9)" stroke="var(--primary-color, #0d6efd)" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="43" fill="none" stroke="var(--primary-color, #0d6efd)" strokeWidth="1" strokeDasharray="2 1" />
          
          {/* Circular Text */}
          <text fill="var(--primary-color, #0d6efd)" fontSize="6.3" fontWeight="700" fontFamily="system-ui, sans-serif">
            <textPath href="#crestTextPath" startOffset="50%" textAnchor="middle">
              YEKATIT 12 HOSPITAL MEDICAL COLLEGE • DMS •
            </textPath>
          </text>
          
          {/* Center Circle */}
          <circle cx="50" cy="50" r="24" fill="#ffffff" stroke="var(--secondary-color, #20c997)" strokeWidth="2" />
          
          {/* Center Emblem: Medical Cross and Book representing medical college */}
          {/* Medical Cross */}
          <path d="M 46.5,38 H 53.5 V 46.5 H 62 V 53.5 H 53.5 V 62 H 46.5 V 53.5 H 38 V 46.5 H 46.5 Z" fill="var(--primary-color, #0d6efd)" />
          
          {/* Small inner shield overlay */}
          <circle cx="50" cy="50" r="4" fill="none" stroke="#ffffff" strokeWidth="1" />
        </svg>
      )}
    </div>
  );
};

export default Logo;
