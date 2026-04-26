import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import DashboardLayout from '@/components/DashboardLayout';
import ProfileSetupForm from '@/components/ProfileSetupForm';
import {
  User, MapPin, Briefcase, IndianRupee, Users,
  Shield, Edit2, CheckCircle2,
} from 'lucide-react';
import '@/styles/profile-page.css';

/* ─── Design tokens (same as ProfileSetupForm) ─────────────────────── */
const T = {
  primary:   '#0d9488',
  primaryDk: '#0f766e',
  primaryLt: 'rgba(13,148,136,0.08)',
  border:    '#e2e8f0',
  muted:     '#94a3b8',
  text:      '#0f172a',
  text2:     '#475569',
  bg:        '#ffffff',
  bgSoft:    '#f8fafc',
};

/* ─── Empty value fallback ──────────────────────────────────────────── */
const EmptyValue = () => (
  <span style={{ color: T.muted, fontStyle: 'italic', fontWeight: 400 }}>
    Not specified
  </span>
);

/* ─── Stat Card ─────────────────────────────────────────────────────── */
const StatCard = ({ icon: Icon, label, value }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 16,
        padding: '20px 22px',
        borderRadius: 18,
        border: `1.5px solid ${hovered ? 'rgba(13,148,136,0.25)' : T.border}`,
        background: T.bg,
        boxShadow: hovered
          ? '0 8px 28px rgba(13,148,136,0.1), 0 2px 8px rgba(15,23,42,0.06)'
          : '0 1px 4px rgba(15,23,42,0.05)',
        transform: hovered ? 'translateY(-3px)' : 'none',
        transition: 'all 0.22s ease',
        cursor: 'default',
      }}
    >
      {/* Icon bubble */}
      <div style={{
        width: 46, height: 46, borderRadius: 13, flexShrink: 0,
        background: hovered ? 'rgba(13,148,136,0.1)' : 'rgba(13,148,136,0.07)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'background 0.2s',
      }}>
        <Icon style={{ width: 20, height: 20, color: T.primary }} />
      </div>

      {/* Text */}
      <div style={{ minWidth: 0, flex: 1 }}>
        <p style={{
          fontSize: '.68rem', fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '.1em', color: T.muted, marginBottom: 4,
        }}>{label}</p>
        <p style={{
          fontSize: '.95rem', fontWeight: 700, color: T.text,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>{value}</p>
      </div>
    </div>
  );
};

/* ─── Profile View ──────────────────────────────────────────────────── */
const UserProfileView = ({ user, onEdit }) => {
  const profile = user?.profile || {};
  const [editHovered, setEditHovered] = useState(false);

  const formatCapitalize = (str) => {
    if (!str) return null;
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  const formatProperCase = (str) => {
    if (!str) return null;
    return str.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  };

  const stats = [
    { icon: User,        label: 'Age',           value: profile.age          ? `${profile.age} yrs`                                      : <EmptyValue /> },
    { icon: Users,       label: 'Family Size',   value: profile.family_size  ? `${profile.family_size} members`                          : <EmptyValue /> },
    { icon: IndianRupee, label: 'Annual Income', value: profile.annual_income ? `₹${Number(profile.annual_income).toLocaleString('en-IN')}` : <EmptyValue /> },
    { icon: MapPin,      label: 'Location',      value: [profile.city, profile.state].filter(Boolean).map(formatProperCase).join(', ')                       || <EmptyValue /> },
    { icon: Briefcase,   label: 'Occupation',    value: profile.occupation ? formatCapitalize(profile.occupation) : <EmptyValue /> },
    { icon: Shield,      label: 'Risk Appetite', value: profile.risk_appetite ? formatCapitalize(profile.risk_appetite) : <EmptyValue /> },
  ];

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0][0].toUpperCase();
  };
  const initials = getInitials(user?.full_name);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      <div style={{
        borderRadius: 24,
        border: `1.5px solid ${T.border}`,
        background: T.bg,
        boxShadow: '0 4px 24px rgba(15,23,42,0.07)',
        overflow: 'hidden',
        position: 'relative',
      }}>

        <div style={{
          padding: '28px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          flexWrap: 'wrap',
        }}>
          {/* Left: avatar + name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            {/* Avatar */}
            <div style={{
              width: 76, height: 76, borderRadius: '50%', flexShrink: 0,
              background: `linear-gradient(135deg, ${T.primary}, ${T.primaryDk})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(13,148,136,0.35)',
              border: '3px solid #fff',
              outline: `3px solid rgba(13,148,136,0.15)`,
            }}>
              <span style={{ color: '#fff', fontSize: '1.75rem', fontWeight: 700, userSelect: 'none' }}>
                {initials}
              </span>
            </div>

            {/* Name + email */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: T.text, margin: 0, letterSpacing: '-0.01em' }}>
                  {user?.full_name}
                </h2>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  fontSize: '.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em',
                  background: 'rgba(13,148,136,0.1)', color: T.primary,
                  border: '1px solid rgba(13,148,136,0.2)',
                  borderRadius: 999, padding: '2px 8px',
                }}>
                  <CheckCircle2 style={{ width: 11, height: 11 }} /> Verified
                </span>
              </div>
              <p style={{ fontSize: '.875rem', color: T.muted, margin: 0, fontWeight: 500 }}>
                {user?.email}
              </p>
            </div>
          </div>

          {/* Right: Edit button */}
          <button
            onClick={onEdit}
            onMouseEnter={() => setEditHovered(true)}
            onMouseLeave={() => setEditHovered(false)}
            data-testid="edit-profile-btn"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '10px 22px', borderRadius: 999, border: 'none',
              background: editHovered
                ? `linear-gradient(135deg, ${T.primary}, ${T.primaryDk})`
                : T.bgSoft,
              color: editHovered ? '#fff' : T.text2,
              fontWeight: 700, fontSize: '.875rem',
              cursor: 'pointer',
              boxShadow: editHovered
                ? '0 4px 14px rgba(13,148,136,0.28)'
                : '0 1px 4px rgba(15,23,42,0.08)',
              // border: `1.5px solid ${editHovered ? 'transparent' : T.border}`,
              transform: editHovered ? 'translateY(-1px)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <Edit2 style={{ width: 15, height: 15 }} />
            Edit Profile
          </button>
        </div>
      </div>

      {/* ─── Stats Grid ─── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
        gap: '1rem',
      }}>
        {stats.map(({ icon, label, value }) => (
          <StatCard key={label} icon={icon} label={label} value={value} />
        ))}
      </div>
    </div>
  );
};

/* ─── Profile Page ──────────────────────────────────────────────────── */
const ProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [liveUser, setLiveUser] = useState(user);

  useEffect(() => { setLiveUser(user); }, [user]);

  const profileCompleted = Boolean(liveUser?.profile_completed);
  const showForm = !profileCompleted || isEditing;

  const handleComplete = (updatedUser) => {
    setLiveUser(updatedUser);
    setIsEditing(false);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pm-profile-page" data-testid="profile-page">
        {/* Page title */}
        <div>
          <p className="pm-page-eyebrow">Account</p>
          <h1 className="pm-page-title" data-testid="profile-heading">
            {showForm && !isEditing ? 'Complete Your ' : 'My '}
            <em>{showForm && !isEditing ? 'Profile' : 'Profile'}</em>
          </h1>
          <p className="pm-page-sub">
            {showForm && !isEditing
              ? 'A few quick details help us personalise your insurance recommendations.'
              : 'Manage your personal information and preferences.'}
          </p>
        </div>

        {showForm ? (
          <ProfileSetupForm isEditing={isEditing} onComplete={handleComplete} />
        ) : (
          <UserProfileView user={liveUser} onEdit={() => setIsEditing(true)} />
        )}
      </div>
    </DashboardLayout>
  );
};

export default ProfilePage;