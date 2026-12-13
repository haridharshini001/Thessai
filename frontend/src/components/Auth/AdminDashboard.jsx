import React, { useState, useEffect, useCallback } from 'react';
import { BACKEND_URL } from '../../lib/api';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Toaster } from 'sonner';
import {
  PlusCircle, Briefcase, Users, BookOpen, ArrowRight, TrendingUp,
  Calendar, Sparkles, ChevronRight, MapPin, Clock3, CheckCircle2
} from 'lucide-react';
import AdminLayout, {
  MetricCard, Card, SectionHeader, PrimaryBtn, StatusBadge, Spinner,
  EmptyState, GREEN
} from '../admin/AdminLayout';

export default function AdminDashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total_users: 0, recent_activities: 0, routes_compared: 0, carbon_checks: 0
  });
  const [pageLoading, setPageLoading] = useState(true);
  const [recentBookings, setRecentBookings] = useState([]);
  const [recentTrips, setRecentTrips] = useState([]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(
        BACKEND_URL + '/api/superadmin/dashboard/stats',
        { cache: 'no-store' }
      );
      const d = await res.json();
      setStats({
        total_users: d?.stats?.total_users || 0,
        recent_activities: d?.stats?.recent_activities || 0,
        routes_compared: d?.stats?.total_routes || 0,
        carbon_checks: d?.stats?.carbon_checks || 0,
      });
    } catch {
      setStats({ total_users: 0, recent_activities: 0, routes_compared: 0, carbon_checks: 0 });
    }
  }, []);

  const fetchRecentData = useCallback(async () => {
    if (!currentUser) return;
    try {
      const [tripsRes, bookRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/trips?organizer_email=${encodeURIComponent(currentUser.email)}`),
        fetch(`${BACKEND_URL}/api/admin/bookings?organizer_email=${encodeURIComponent(currentUser.email)}`)
      ]);
      if (tripsRes.ok) {
        const d = await tripsRes.json();
        setRecentTrips((d.trips || []).slice(0, 4));
      }
      if (bookRes.ok) {
        const d = await bookRes.json();
        setRecentBookings((d.bookings || []).slice(0, 5));
      }
    } catch {
      // non-fatal
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) {
      navigate('/admin/login');
      return;
    }
    if (currentUser.role !== 'admin' && currentUser.role !== 'superadmin') {
      navigate('/admin/login');
      return;
    }
    Promise.all([fetchStats(), fetchRecentData()])
      .finally(() => setPageLoading(false));
  }, [currentUser, navigate, fetchStats, fetchRecentData]);

  if (pageLoading) {
    return (
      <AdminLayout title="Dashboard">
        <Spinner />
      </AdminLayout>
    );
  }

  const orgName = currentUser?.organization_id
    ? currentUser.organization_id.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    : 'Your Organization';

  const confirmedBookings = recentBookings.filter(
    b => b.booking_status === 'confirmed'
  );
  const totalPassengers = confirmedBookings.reduce(
    (s, b) => s + (b.passenger_count || 1), 0
  );
  const totalRevenue = confirmedBookings.reduce(
    (s, b) => s + (b.total_amount || 0), 0
  );

  const metrics = [
    [Briefcase, 'Published Trips', recentTrips.length, 'Active travel packages', 'lime'],
    [BookOpen, 'Total Bookings', recentBookings.length, 'Recent reservations', 'blue'],
    [Users, 'Passengers', totalPassengers, 'Confirmed travelers', 'violet'],
    [TrendingUp, 'Revenue', `₹${totalRevenue.toLocaleString('en-IN')}`, 'Confirmed booking value', 'amber']
  ];

  const quickActions = [
    ['/admin/create-trip', PlusCircle, 'Create New Trip', 'Publish a new journey', true],
    ['/admin/bookings', BookOpen, 'Manage Bookings', 'Review reservations', false],
    ['/admin/passengers', Users, 'View Passengers', 'See traveler details', false],
    ['/admin/broadcast', Calendar, 'Send Broadcast', 'Reach your travelers', false]
  ];

  return (
    <AdminLayout title="" subtitle="" actions={null}>
      <Toaster position="top-right" richColors />

      <div className="premium-dashboard">
        <section className="premium-hero">
          <div className="hero-copy">
            <div className="eyebrow hero-eyebrow">
              <span className="eyebrow-dot" />
              TRAVEL OPERATIONS
            </div>
            <h1>
              Welcome back,
              <span>{currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Admin'}.</span>
            </h1>
            <p>
              Keep your journeys moving smoothly. Manage trips, bookings and
              passengers for <strong>{orgName}</strong> from one calm,
              focused workspace.
            </p>
            <div className="hero-actions">
              <Link to="/admin/create-trip">
                <button className="premium-primary-btn">
                  <PlusCircle size={17} />
                  New Trip
                  <ArrowRight size={16} />
                </button>
              </Link>
              <Link to="/admin/trips" className="hero-secondary-link">
                Explore trips <ChevronRight size={16} />
              </Link>
            </div>
          </div>

          <div className="hero-orb-wrap" aria-hidden="true">
            <div className="hero-orb">
              <div className="orb-inner"><MapPin size={31} /></div>
            </div>
            <div className="orb-card orb-card-top">
              <CheckCircle2 size={15} /> <span>Trips on track</span>
            </div>
            <div className="orb-card orb-card-bottom">
              <Sparkles size={15} /> <span>Travel smarter</span>
            </div>
          </div>
        </section>

        <section className="stats-grid">
          {metrics.map(([Icon, label, value, description, accent]) => (
            <div className={`stat-card stat-${accent}`} key={label}>
              <div className="stat-top">
                <div className="stat-icon"><Icon size={18} /></div>
                <span className="stat-label">{label}</span>
              </div>
              <div className="stat-value">{value}</div>
              <div className="stat-description">{description}</div>
            </div>
          ))}
        </section>

        <section className="intelligence-strip">
          <div>
            <div className="strip-kicker"><Sparkles size={14} /> YOUR TRAVEL WORKSPACE</div>
            <h2>Everything important,<span> right where you need it.</span></h2>
            <p>
              A cleaner overview of your journeys, reservations and traveler
              activity — without the dashboard clutter.
            </p>
          </div>
          <div className="strip-badge">
            <Clock3 size={17} />
            <div><strong>Stay in control</strong><small>Real-time workspace</small></div>
          </div>
        </section>

        <div className="dashboard-content-grid">
          <section className="premium-panel">
            <SectionHeader
              title="My Trips"
              action={
                <Link to="/admin/trips" className="premium-view-link">
                  View all <ArrowRight size={14} />
                </Link>
              }
            />
            <div className="panel-content">
              {recentTrips.length === 0 ? (
                <EmptyState icon={Briefcase} title="No trips yet" description="Create your first trip package." />
              ) : recentTrips.map(t => (
                <Link key={t.id} to="/admin/trips" className="trip-row">
                  <div className="trip-image">
                    <img
                      src={t.cover_image || 'https://images.unsplash.com/photo-1566837430541-118fa0ef2b77?q=80&w=300'}
                      alt={t.title}
                    />
                  </div>
                  <div className="trip-info">
                    <div className="trip-title">{t.title}</div>
                    <div className="trip-meta">
                      <Calendar size={12} /> {t.days}D/{t.nights}N <span>•</span> {t.start_date}
                    </div>
                  </div>
                  <StatusBadge status={t.status} />
                </Link>
              ))}
            </div>
          </section>

          <section className="premium-panel bookings-panel">
            <SectionHeader
              title="Recent Bookings"
              action={
                <Link to="/admin/bookings" className="premium-view-link">
                  View all <ArrowRight size={14} />
                </Link>
              }
            />
            <div className="booking-table-wrap">
              {recentBookings.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No bookings yet"
                  description="Bookings will appear here once travelers reserve a trip."
                />
              ) : (
                <table className="premium-table">
                  <thead>
                    <tr>
                      {['Booking ID', 'Trip', 'Pax', 'Amount', 'Status'].map(h => <th key={h}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {recentBookings.map(b => (
                      <tr key={b.booking_id}>
                        <td><span className="booking-id">{b.booking_id?.slice(-8)}</span></td>
                        <td><span className="booking-trip">{b.trip_title}</span></td>
                        <td className="pax-cell">{b.passenger_count || 1}</td>
                        <td><strong>₹{b.total_amount?.toLocaleString('en-IN')}</strong></td>
                        <td><StatusBadge status={b.booking_status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </div>

        <section className="quick-section">
          <div className="quick-heading">
            <div>
              <div className="eyebrow">SHORTCUTS</div>
              <h2>Quick actions</h2>
            </div>
            <span>Move faster with the tools you use most.</span>
          </div>

          <div className="quick-grid">
            {quickActions.map(([to, Icon, label, description, dark]) => (
              <Link key={to} to={to} className={`quick-card ${dark ? 'quick-dark' : ''}`}>
                <div className="quick-icon"><Icon size={18} /></div>
                <div className="quick-copy">
                  <strong>{label}</strong>
                  <span>{description}</span>
                </div>
                <ArrowRight className="quick-arrow" size={16} />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <style>{`
        .premium-dashboard {
          --ink:#142019; --soft:#eef3ee; --muted:#69736d;
          --line:#e4e9e5; --lime:#d8f36a;
          width:100%; max-width:1440px; margin:0 auto; padding:0 0 3rem;
          color:var(--ink);
        }
        .premium-hero {
          min-height:330px; border-radius:32px;
          background:radial-gradient(circle at 82% 30%,rgba(216,243,106,.14),transparent 28%),
            linear-gradient(135deg,#142019 0%,#1c2b22 60%,#24372b 100%);
          color:#fff; padding:3rem 3.2rem; display:flex; align-items:center;
          justify-content:space-between; overflow:hidden; position:relative;
          margin-bottom:1.25rem; box-shadow:0 18px 55px rgba(20,32,25,.13);
        }
        .premium-hero:after {
          content:""; position:absolute; width:330px; height:330px;
          border:1px solid rgba(255,255,255,.08); border-radius:50%;
          right:70px; top:-115px;
        }
        .hero-copy {position:relative;z-index:2;max-width:720px}
        .eyebrow {font-size:.68rem;letter-spacing:.15em;font-weight:800;color:#7d8a82;margin-bottom:.7rem}
        .hero-eyebrow {color:#b9c6be;display:flex;align-items:center;gap:.5rem}
        .eyebrow-dot {width:7px;height:7px;border-radius:50%;background:var(--lime);box-shadow:0 0 0 5px rgba(216,243,106,.08)}
        .hero-copy h1 {margin:0;font-family:"Outfit","Inter",sans-serif;font-size:clamp(2.25rem,5vw,4.15rem);line-height:.98;letter-spacing:-.055em;font-weight:600}
        .hero-copy h1 span {display:block;color:var(--lime)}
        .hero-copy p {margin:1.2rem 0 0;max-width:650px;color:#b7c1ba;line-height:1.7;font-size:.93rem}
        .hero-copy p strong {color:#fff;font-weight:600}
        .hero-actions {display:flex;align-items:center;gap:1.2rem;margin-top:1.55rem}
        .premium-primary-btn {border:0;display:inline-flex;align-items:center;gap:.55rem;padding:.82rem 1.1rem;border-radius:14px;background:#fff;color:var(--ink);font-weight:750;font-size:.82rem;cursor:pointer;transition:transform .2s,box-shadow .2s}
        .premium-primary-btn:hover {transform:translateY(-2px);box-shadow:0 10px 25px rgba(0,0,0,.16)}
        .hero-secondary-link {color:#dce4df;text-decoration:none;font-size:.82rem;font-weight:650;display:inline-flex;align-items:center}
        .hero-secondary-link:hover {color:var(--lime)}
        .hero-orb-wrap {width:255px;height:255px;position:relative;flex-shrink:0;display:grid;place-items:center;z-index:1}
        .hero-orb {width:175px;height:175px;border-radius:50%;background:rgba(216,243,106,.08);border:1px solid rgba(216,243,106,.25);display:grid;place-items:center;box-shadow:0 0 0 22px rgba(216,243,106,.025),0 0 0 48px rgba(216,243,106,.018)}
        .orb-inner {width:82px;height:82px;border-radius:27px;display:grid;place-items:center;background:rgba(216,243,106,.13);color:var(--lime);border:1px solid rgba(216,243,106,.22)}
        .orb-card {position:absolute;display:flex;align-items:center;gap:.45rem;padding:.55rem .72rem;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(12px);font-size:.68rem;font-weight:650;color:#edf3ee}
        .orb-card svg {color:var(--lime)}
        .orb-card-top {top:17px;right:0}.orb-card-bottom {bottom:18px;left:4px}
        .stats-grid {display:grid;grid-template-columns:repeat(4,1fr);gap:.9rem;margin-bottom:1.25rem}
        .stat-card {min-height:142px;background:#fff;border:1px solid var(--line);border-radius:24px;padding:1.15rem 1.2rem;box-shadow:0 5px 20px rgba(20,32,25,.035);transition:transform .2s,border-color .2s,box-shadow .2s}
        .stat-card:hover {transform:translateY(-3px);border-color:#d3ddd5;box-shadow:0 14px 35px rgba(20,32,25,.07)}
        .stat-top {display:flex;align-items:center;gap:.65rem}.stat-icon {width:36px;height:36px;border-radius:12px;display:grid;place-items:center}
        .stat-lime .stat-icon{background:#eef6d7;color:#607d18}.stat-blue .stat-icon{background:#edf4fb;color:#2563eb}.stat-violet .stat-icon{background:#f2edfb;color:#7c3aed}.stat-amber .stat-icon{background:#fff5df;color:#b7791f}
        .stat-label{color:#69736d;font-size:.72rem;font-weight:700}.stat-value{margin-top:1rem;font-family:"Outfit","Inter",sans-serif;font-size:1.75rem;letter-spacing:-.04em;font-weight:650}.stat-description{margin-top:.15rem;color:#9aa39d;font-size:.68rem}
        .intelligence-strip {background:var(--soft);border-radius:28px;padding:1.55rem 1.75rem;display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1.25rem}
        .strip-kicker{display:flex;align-items:center;gap:.45rem;color:#728078;font-size:.64rem;font-weight:800;letter-spacing:.13em}.strip-kicker svg{color:#607d18}
        .intelligence-strip h2{margin:.45rem 0 .3rem;font-family:"Outfit","Inter",sans-serif;font-size:1.45rem;letter-spacing:-.035em}.intelligence-strip h2 span{color:#65736a}
        .intelligence-strip p{margin:0;color:#78847c;font-size:.76rem;line-height:1.6}
        .strip-badge{flex-shrink:0;display:flex;align-items:center;gap:.65rem;background:#142019;color:#fff;padding:.75rem .9rem;border-radius:15px}.strip-badge svg{color:var(--lime)}
        .strip-badge strong,.strip-badge small{display:block}.strip-badge strong{font-size:.72rem}.strip-badge small{color:#aebbb3;font-size:.62rem;margin-top:.15rem}
        .dashboard-content-grid{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.5fr);gap:1.25rem;align-items:start}
        .premium-panel{background:#fff;border:1px solid var(--line);border-radius:28px;overflow:hidden;box-shadow:0 5px 20px rgba(20,32,25,.035)}
        .premium-panel>div:first-child{border-bottom:1px solid #edf0ee;padding:1.15rem 1.25rem}.premium-panel h3{font-family:"Outfit","Inter",sans-serif;font-size:.98rem;letter-spacing:-.02em}
        .premium-view-link{text-decoration:none;color:#607d18;display:inline-flex;align-items:center;gap:.25rem;font-size:.72rem;font-weight:750}.premium-view-link:hover{color:#142019}
        .panel-content{padding:.35rem 0}.trip-row{display:flex;align-items:center;gap:.8rem;padding:.82rem 1.15rem;text-decoration:none;border-bottom:1px solid #f1f3f1;transition:background .18s}.trip-row:last-child{border-bottom:0}.trip-row:hover{background:#f8faf8}
        .trip-image{width:48px;height:48px;border-radius:14px;overflow:hidden;flex-shrink:0;background:#edf0ee}.trip-image img{width:100%;height:100%;object-fit:cover;display:block}
        .trip-info{min-width:0;flex:1}.trip-title{color:#18211c;font-size:.78rem;font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.trip-meta{margin-top:.3rem;color:#929c95;font-size:.63rem;display:flex;align-items:center;gap:.3rem}
        .booking-table-wrap{overflow-x:auto}.premium-table{width:100%;border-collapse:collapse;font-size:.76rem}.premium-table th{padding:.75rem 1rem;text-align:left;background:#f8faf8;border-bottom:1px solid #edf0ee;color:#929c95;font-size:.62rem;font-weight:800;text-transform:uppercase;letter-spacing:.07em;white-space:nowrap}
        .premium-table td{padding:.82rem 1rem;border-bottom:1px solid #f1f3f1;color:#3e4842;white-space:nowrap}.premium-table tbody tr{transition:background .16s}.premium-table tbody tr:hover{background:#fafcf9}
        .booking-id{font-family:monospace;font-size:.68rem;color:#69736d;font-weight:700}.booking-trip{display:block;max-width:190px;overflow:hidden;text-overflow:ellipsis;color:#18211c;font-weight:650}.pax-cell{text-align:center}
        .quick-section{margin-top:1.35rem}.quick-heading{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:.8rem}.quick-heading .eyebrow{margin-bottom:.25rem}.quick-heading h2{margin:0;font-family:"Outfit","Inter",sans-serif;font-size:1.35rem;letter-spacing:-.035em}.quick-heading>span{color:#8a958e;font-size:.72rem}
        .quick-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:.85rem}.quick-card{min-height:104px;display:flex;align-items:center;gap:.75rem;padding:1rem;border:1px solid var(--line);border-radius:21px;background:#fff;color:#18211c;text-decoration:none;transition:transform .2s,border-color .2s,box-shadow .2s}
        .quick-card:hover{transform:translateY(-3px);border-color:#cad5cd;box-shadow:0 12px 30px rgba(20,32,25,.07)}.quick-dark{background:#142019;color:#fff;border-color:#142019}
        .quick-icon{width:38px;height:38px;border-radius:13px;display:grid;place-items:center;background:var(--soft);color:#617b1c;flex-shrink:0}.quick-dark .quick-icon{background:rgba(216,243,106,.13);color:var(--lime)}
        .quick-copy{min-width:0;flex:1}.quick-copy strong,.quick-copy span{display:block}.quick-copy strong{font-size:.76rem;font-weight:750}.quick-copy span{color:#919b95;font-size:.62rem;margin-top:.25rem}.quick-dark .quick-copy span{color:#aebbb3}
        .quick-arrow{color:#a0aaa4;flex-shrink:0}.quick-dark .quick-arrow{color:var(--lime)}
        @media(max-width:1100px){.hero-orb-wrap{opacity:.65;transform:scale(.88);margin-right:-1rem}.quick-grid{grid-template-columns:repeat(2,1fr)}}
        @media(max-width:900px){.stats-grid{grid-template-columns:repeat(2,1fr)}.dashboard-content-grid{grid-template-columns:1fr}}
        @media(max-width:700px){.premium-hero{min-height:auto;padding:2rem 1.4rem;border-radius:25px}.hero-copy h1{font-size:2.5rem}.hero-orb-wrap{display:none}.intelligence-strip{align-items:flex-start;flex-direction:column;padding:1.3rem}.strip-badge{width:100%}.stats-grid,.quick-grid{grid-template-columns:1fr}.quick-heading{align-items:flex-start;flex-direction:column;gap:.3rem}}
        @media(max-width:480px){.hero-actions{align-items:flex-start;flex-direction:column;gap:.8rem}.stat-card{min-height:125px}.premium-panel{border-radius:22px}}
      `}</style>
    </AdminLayout>
  );
}
