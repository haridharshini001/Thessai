import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { BACKEND_URL } from '../../lib/api';
import { 
  Users, Shield, Map, CreditCard, Bell, BarChart2, 
  LayoutDashboard, LogOut, Plus, Edit, Lock, Trash2, 
  Pause, Play, RefreshCw, X, Check, Globe, HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Toaster, toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// ─── Sub-Component: Platform Stats & Revenue Chart ──────────────────────────
const DashboardOverview = ({ superadminEmail }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(BACKEND_URL + '/api/superadmin/dashboard/stats', {
          headers: { 'x-superadmin-email': superadminEmail || '' }
        });
        if (!res.ok) throw new Error('Unauthorised');
        const d = await res.json();
        setData(d);
      } catch (e) {
        console.error(e);
        toast.error('Failed to load dashboard statistics');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [superadminEmail]);

  if (loading) return (
    <div className="flex flex-col gap-6 w-full animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-28 bg-white/5 border border-white/10 rounded-2xl" />
        ))}
      </div>
      <div className="h-80 bg-white/5 border border-white/10 rounded-2xl" />
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Registered Organizations', value: data?.stats?.total_organizations || '0', icon: <Shield className="w-8 h-8 text-indigo-400" /> },
          { label: 'Platform Trips', value: data?.stats?.total_trips || '0', icon: <Map className="w-8 h-8 text-amber-400" /> },
          { label: 'Total Bookings', value: data?.stats?.total_bookings || '0', icon: <Users className="w-8 h-8 text-purple-400" /> },
          { label: 'Dynamic Revenue', value: '₹' + (data?.stats?.revenue?.toLocaleString() || '0'), icon: <CreditCard className="w-8 h-8 text-emerald-400" /> },
        ].map((stat, i) => (
          <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-md flex items-center gap-4 hover:border-violet-500/20 transition-all duration-300">
            <div className="p-3 bg-white/5 rounded-xl border border-white/5 select-none">{stat.icon}</div>
            <div>
              <div className="text-3xl font-extrabold text-white mb-1 tracking-tight">{stat.value}</div>
              <div className="text-xs text-gray-400 font-medium tracking-wide uppercase">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="h-96 bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col backdrop-blur-md">
          <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-indigo-400" />
            Marketplace Booking & Revenue Growth
          </h3>
          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.chartData || []} margin={{ top: 10, right: 15, bottom: 5, left: -5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" fontSize={11} className="font-mono" />
                <YAxis stroke="rgba(255,255,255,0.4)" fontSize={11} className="font-mono" />
                <Tooltip contentStyle={{ backgroundColor: '#0f0c29', borderRadius: '12px', border: '1px solid rgba(139,92,246,0.3)', color: '#fff' }} />
                <Line name="Bookings" type="monotone" dataKey="bookings" stroke="#818cf8" strokeWidth={3.5} dot={{ r: 4, stroke: '#818cf8', strokeWidth: 1 }} activeDot={{ r: 6 }} />
                <Line name="Revenue (₹)" type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3.5} dot={{ r: 4, stroke: '#10b981', strokeWidth: 1 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
      </div>
    </div>
  );
};

// ─── Sub-Component: Organizations Management ───────────────────────────────
const OrganizationsManagement = ({ superadminEmail }) => {
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  
  const [name, setName] = useState('');
  const [logo, setLogo] = useState('');
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('India');
  const [status, setStatus] = useState('active');

  const fetchOrgs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(BACKEND_URL + '/api/superadmin/organizations', {
        headers: { 'x-superadmin-email': superadminEmail || '' }
      });
      if (res.ok) {
        const d = await res.json();
        setOrgs(d.organizations || []);
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to load organizations database');
    } finally {
      setLoading(false);
    }
  }, [superadminEmail]);

  useEffect(() => {
    fetchOrgs();
  }, [fetchOrgs]);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setSelectedId(null);
    setName('');
    setLogo('');
    setDescription('');
    setEmail('');
    setPhone('');
    setCity('');
    setCountry('India');
    setStatus('active');
    setShowModal(true);
  };

  const handleOpenEdit = (org) => {
    setIsEditing(true);
    setSelectedId(org.id);
    setName(org.name || '');
    setLogo(org.logo || '');
    setDescription(org.description || '');
    setEmail(org.email || '');
    setPhone(org.phone || '');
    setCity(org.city || '');
    setCountry(org.country || 'India');
    setStatus(org.status || 'active');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { name, logo, description, email, phone, city, country, status };
    const method = isEditing ? 'PUT' : 'POST';
    const url = isEditing 
      ? `${BACKEND_URL}/api/superadmin/organizations/${selectedId}` 
      : `${BACKEND_URL}/api/superadmin/organizations`;

    try {
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'x-superadmin-email': superadminEmail || ''
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success(isEditing ? 'Organization profile updated' : 'Organization registered successfully');
        setShowModal(false);
        fetchOrgs();
      } else {
        toast.error('Failed to submit form details');
      }
    } catch (err) {
      toast.error('Error saving organization');
    }
  };

  const toggleStatus = async (org) => {
    const nextStatus = org.status === 'active' ? 'suspended' : 'active';
    const updated = { ...org, status: nextStatus };
    try {
      const res = await fetch(`${BACKEND_URL}/api/superadmin/organizations/${org.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'x-superadmin-email': superadminEmail || ''
        },
        body: JSON.stringify(updated)
      });
      if (res.ok) {
        toast.success(`Organization status changed to ${nextStatus}`);
        fetchOrgs();
      } else {
        toast.error('Failed to update status');
      }
    } catch (e) {
      toast.error('Error updating status');
    }
  };

  const deleteOrg = async (id) => {
    if (!window.confirm("Are you sure you want to delete this travel brand from the marketplace?")) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/superadmin/organizations/${id}`, {
        method: 'DELETE',
        headers: { 'x-superadmin-email': superadminEmail || '' }
      });
      if (res.ok) {
        toast.success('Organization removed');
        fetchOrgs();
      } else {
        toast.error('Failed to delete organization');
      }
    } catch (e) {
      toast.error('Error deleting organization');
    }
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md">
      <div className="p-6 border-b border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-base font-bold text-white">Marketplace Travel Brands</h3>
          <p className="text-xs text-purple-300/40">Register and manage independent travel companies and organizational entities.</p>
        </div>
        <button 
          onClick={handleOpenCreate} 
          className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-500/10 cursor-pointer select-none transition-all duration-200"
        >
          <Plus size={14} /> Register Organization
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-400">
          <thead className="bg-black/20 text-xs uppercase font-semibold text-gray-500 tracking-wider">
            <tr>
              <th className="px-6 py-4">Brand Logo / Name</th>
              <th className="px-6 py-4">Contact</th>
              <th className="px-6 py-4 font-mono">ID</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">Loading organizations database...</td></tr>
            ) : orgs.length === 0 ? (
              <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">No travel brands registered on the marketplace yet.</td></tr>
            ) : orgs.map((org) => (
              <tr key={org.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 font-medium text-gray-200 flex items-center gap-3">
                  {org.logo ? (
                    <img src={org.logo} alt={org.name} className="w-9 h-9 rounded-lg object-cover border border-white/10 bg-white/5" onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=80" }} />
                  ) : (
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 uppercase">{org.name?.[0]}</div>
                  )}
                  <div>
                    <div className="text-sm font-bold text-gray-100">{org.name}</div>
                    <div className="text-xs text-gray-500 font-medium">{org.city}, {org.country}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-xs font-medium text-gray-300">{org.email || 'N/A'}</div>
                  <div className="text-[10px] text-gray-500 font-mono">{org.phone || 'N/A'}</div>
                </td>
                <td className="px-6 py-4 font-mono text-xs text-indigo-300/60">{org.id}</td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-0.5 inline-flex items-center gap-1 rounded-full text-xs font-semibold capitalize ${org.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${org.status === 'active' ? 'bg-emerald-400' : 'bg-red-400'}`} />
                    {org.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-3">
                    <button onClick={() => toggleStatus(org)} className="text-amber-400/80 hover:text-amber-300 font-semibold text-xs flex items-center gap-1 transition-all cursor-pointer">
                      {org.status === 'active' ? <Pause size={12} /> : <Play size={12} />}
                      {org.status === 'active' ? 'Pause' : 'Activate'}
                    </button>
                    <button onClick={() => handleOpenEdit(org)} className="text-indigo-400 hover:text-indigo-300 font-semibold text-xs flex items-center gap-1 transition-all cursor-pointer">
                      <Edit size={12} /> Edit
                    </button>
                    <button onClick={() => deleteOrg(org.id)} className="text-red-400/80 hover:text-red-400 font-semibold text-xs flex items-center gap-1 transition-all cursor-pointer">
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#0e0a24] border border-white/10 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-black/10">
              <h4 className="text-base font-bold text-white">{isEditing ? 'Modify Brand Settings' : 'Register New Tour Brand'}</h4>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white transition-colors cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Company / Agency Name</label>
                  <input required placeholder="GT Holidays Ltd" type="text" value={name} onChange={e=>setName(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Brand Logo URL</label>
                  <input placeholder="https://img.logo.com/brand.png" type="text" value={logo} onChange={e=>setLogo(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Tour Description / Bio</label>
                  <textarea placeholder="Tell us about the trip packages, specialization or profile..." value={description} onChange={e=>setDescription(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 h-20 resize-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Business Email</label>
                  <input placeholder="partner@brand.com" required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Office Phone</label>
                  <input placeholder="+91 44 233..." required type="text" value={phone} onChange={e=>setPhone(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Headquarters City</label>
                  <input placeholder="Chennai" required type="text" value={city} onChange={e=>setCity(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Country</label>
                  <input placeholder="India" required type="text" value={country} onChange={e=>setCountry(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl text-gray-400 hover:text-white transition-colors cursor-pointer text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-500/10 cursor-pointer">
                  {isEditing ? 'Save Changes' : 'Confirm Registration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Sub-Component: Admins Management ──────────────────────────────────────
const AdminsManagement = ({ superadminEmail }) => {
  const [admins, setAdmins] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showAdd, setShowAdd] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState(null);
  
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newOrgId, setNewOrgId] = useState('');
  
  const [resetPwd, setResetPwd] = useState('');

  const fetchAssets = useCallback(async () => {
    try {
      setLoading(true);
      // Fetch Organizations first (needed to populate parent org dropdown selector)
      const r1 = await fetch(BACKEND_URL + '/api/superadmin/organizations', {
        headers: { 'x-superadmin-email': superadminEmail || '' }
      });
      const d1 = await r1.json();
      setOrgs(d1.organizations || []);
      if (d1.organizations && d1.organizations.length > 0) {
        setNewOrgId(d1.organizations[0].id);
      }
      
      // Fetch Admins
      const r2 = await fetch(BACKEND_URL + '/api/superadmin/admins', {
        headers: { 'x-superadmin-email': superadminEmail || '' }
      });
      const d2 = await r2.json();
      setAdmins(d2.admins || []);
    } catch(e) {
      console.error(e);
      toast.error('Failed to load platform admins');
    } finally {
      setLoading(false);
    }
  }, [superadminEmail]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newOrgId) return toast.error('An active organization must be assigned');
    try {
      const res = await fetch(BACKEND_URL + '/api/superadmin/admins', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-superadmin-email': superadminEmail || ''
        },
        body: JSON.stringify({ email: newEmail, password: newPassword, name: newName, organization_id: newOrgId })
      });
      if (res.ok) {
        toast.success(`Admin registered under assigned organization`);
        setShowAdd(false); 
        setNewEmail(''); 
        setNewPassword(''); 
        setNewName('');
        fetchAssets();
      } else {
        const errorData = await res.json();
        toast.error(errorData?.detail || 'Failed to register admin account');
      }
    } catch(e) {
      toast.error('Connection failure registering admin account');
    }
  };

  const handleToggleStatus = async (adminId) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/superadmin/admins/${adminId}/status`, {
        method: 'PUT',
        headers: { 'x-superadmin-email': superadminEmail || '' }
      });
      if (res.ok) {
        const payload = await res.json();
        toast.success(`Admin account status: ${payload.status}`);
        fetchAssets();
      } else {
        toast.error('Failed to toggle status');
      }
    } catch(err) {
      toast.error('Request status toggle failed');
    }
  };

  const handleOpenReset = (admId) => {
    setSelectedAdminId(admId);
    setResetPwd('');
    setShowReset(true);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${BACKEND_URL}/api/superadmin/admins/${selectedAdminId}/reset-password`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'x-superadmin-email': superadminEmail || ''
        },
        body: JSON.stringify({ new_password: resetPwd })
      });
      if (res.ok) {
        toast.success('Admin password reset successfully');
        setShowReset(false);
      } else {
        toast.error('Failed to reset account password');
      }
    } catch(err) {
      toast.error('Error updating password details');
    }
  };

  const handleDelete = async (adminId) => {
    if (!window.confirm("Delete this admin account? The user will immediately lose access to their Dashboard.")) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/superadmin/admins/${adminId}`, {
        method: 'DELETE',
        headers: { 'x-superadmin-email': superadminEmail || '' }
      });
      if (res.ok) {
        toast.success('Admin account deleted');
        fetchAssets();
      } else {
        toast.error('Deletion request rejected');
      }
    } catch(err) {
      toast.error('Error deleting account');
    }
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md">
      <div className="p-6 border-b border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-base font-bold text-white">Administrative Accounts</h3>
          <p className="text-xs text-purple-300/40 font-medium">Monitor or assign administrative managers to control registered travel organizations.</p>
        </div>
        <button 
          onClick={() => setShowAdd(!showAdd)} 
          className="flex items-center gap-1.5 px-4 py-2 border border-white/10 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-semibold cursor-pointer transition"
        >
          {showAdd ? 'Cancel Form' : '+ Add New Administrator'}
        </button>
      </div>

      {showAdd && (
        <div className="p-6 bg-black/20 border-b border-white/10">
          <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Full Name</label>
              <input required type="text" value={newName} onChange={e=>setNewName(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-indigo-500" placeholder="GT Manager" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Login Email</label>
              <input required type="email" value={newEmail} onChange={e=>setNewEmail(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-indigo-500" placeholder="admin@gtholidays.com" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Password</label>
              <input required type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-indigo-500" placeholder="••••••••" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Linked Organisation Dropdown</label>
              <select value={newOrgId} onChange={e=>setNewOrgId(e.target.value)} className="w-full bg-[#14102e] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-indigo-500">
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
            <div className="col-span-full flex justify-end">
              <button type="submit" className="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-500/10 cursor-pointer">
                Confirm Registration
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-400">
          <thead className="bg-black/20 text-xs uppercase font-semibold text-gray-500 tracking-wider">
            <tr>
              <th className="px-6 py-4">Manager Email</th>
              <th className="px-6 py-4">Assigned Brand</th>
              <th className="px-6 py-4">Account Status</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan="4" className="px-6 py-8 text-center text-gray-500">Loading administrators database...</td></tr>
            ) : admins.length === 0 ? (
              <tr><td colSpan="4" className="px-6 py-8 text-center text-gray-500">No organizational administrative accounts configured.</td></tr>
            ) : admins.map((adm) => (
              <tr key={adm.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 uppercase">
                    {adm.display_name?.[0] || adm.email?.[0]}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-200">{adm.display_name || 'Admin Manager'}</div>
                    <div className="text-xs text-gray-500">{adm.email}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    🏢 {adm.organization_name}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-0.5 inline-flex items-center gap-1 rounded-full text-xs font-semibold capitalize ${adm.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${adm.status === 'active' ? 'bg-emerald-400' : 'bg-red-400'}`} />
                    {adm.status === 'active' ? 'Active' : 'Suspended'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-4">
                    <button onClick={() => handleToggleStatus(adm.id)} className="text-amber-400 hover:text-amber-300 font-semibold text-xs flex items-center gap-1 transition cursor-pointer">
                      {adm.status === 'active' ? <Pause size={12} /> : <Play size={12} />}
                      {adm.status === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                    <button onClick={() => handleOpenReset(adm.id)} className="text-indigo-400 hover:text-indigo-300 font-semibold text-xs flex items-center gap-1 transition cursor-pointer">
                      <Lock size={12} /> Reset Password
                    </button>
                    <button onClick={() => handleDelete(adm.id)} className="text-red-400 hover:text-red-300 font-semibold text-xs flex items-center gap-1 transition cursor-pointer">
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#0e0a24] border border-white/10 w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Lock size={14} className="text-indigo-400" />
                Change Password
              </h4>
              <button onClick={() => setShowReset(false)} className="text-gray-400 hover:text-white cursor-pointer"><X size={16} /></button>
            </div>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5">New Administrative Password</label>
                <input required type="password" value={resetPwd} onChange={e=>setResetPwd(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500" placeholder="Enter new password" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowReset(false)} className="px-3 py-1.5 text-xs text-gray-400 hover:text-white cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Sub-Component: Trips Platform View ────────────────────────────────────
const TripsManagement = ({ superadminEmail }) => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrips = async () => {
      try {
        const res = await fetch(BACKEND_URL + '/api/superadmin/trips', {
          headers: { 'x-superadmin-email': superadminEmail || '' }
        });
        if (res.ok) {
          const d = await res.json();
          setTrips(d.trips || []);
        }
      } catch (e) {
        console.error(e);
        toast.error('Failed to query marketplace package database');
      } finally {
        setLoading(false);
      }
    };
    fetchTrips();
  }, [superadminEmail]);

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md">
      <div className="p-6 border-b border-white/10">
        <h3 className="text-base font-bold text-white">Marketplace Published Trips</h3>
        <p className="text-xs text-purple-300/40 font-medium">Verify or inspect all active package itineraries published across independent tour operations.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-400">
          <thead className="bg-black/20 text-xs uppercase font-semibold text-gray-500 tracking-wider">
            <tr>
              <th className="px-6 py-4">Tour Title / Duration</th>
              <th className="px-6 py-4">Publishing Tour Brand</th>
              <th className="px-6 py-4">Adult Pricing</th>
              <th className="px-6 py-4">Current Bookings</th>
              <th className="px-6 py-4">Trips Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">Loading catalog...</td></tr>
            ) : trips.length === 0 ? (
              <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">No active tour packages published in database.</td></tr>
            ) : trips.map((t) => (
              <tr key={t.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 flex items-center gap-3">
                  <img src={t.cover_image} alt={t.title} className="w-12 h-9 rounded object-cover border border-white/10 bg-white/5 shrink-0" onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=80" }} />
                  <div>
                    <div className="text-sm font-bold text-gray-100">{t.title}</div>
                    <div className="text-[10px] text-gray-500 font-medium">{t.days} Days / {t.nights} Nights · Start from {t.start_location}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-gray-500/10 text-indigo-400 border border-indigo-500/20">
                    🏢 {t.organization_name || 'Platform Default'}
                  </span>
                </td>
                <td className="px-6 py-4 font-mono font-medium text-emerald-400">₹{t.price_adult?.toLocaleString()}</td>
                <td className="px-6 py-4 font-mono text-xs">
                  {t.booked_count || 0} / {t.max_capacity} seats
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-0.5 inline-flex items-center gap-1 rounded-full text-xs font-semibold capitalize ${
                    t.status === 'published' ? 'bg-emerald-500/10 text-emerald-400' :
                    t.status === 'fully_booked' ? 'bg-amber-500/10 text-amber-400' :
                    t.status === 'draft' ? 'bg-gray-500/10 text-gray-400' : 'bg-indigo-500/10 text-indigo-400'
                  }`}>
                    {t.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Sub-Component: Platform Bookings Ledger ──────────────────────────────
const BookingsPlatformManagement = ({ superadminEmail }) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLedger = async () => {
      try {
        const res = await fetch(BACKEND_URL + '/api/superadmin/bookings', {
          headers: { 'x-superadmin-email': superadminEmail || '' }
        });
        if (res.ok) {
          const d = await res.json();
          setBookings(d.bookings || []);
        }
      } catch(e) {
        console.error(e);
        toast.error('Failed to load global bookings dataset');
      } finally {
        setLoading(false);
      }
    };
    fetchLedger();
  }, [superadminEmail]);

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md">
      <div className="p-6 border-b border-white/10">
        <h3 className="text-base font-bold text-white">Global Bookings Ledger</h3>
        <p className="text-xs text-purple-300/40 font-medium">Verify overall transactions & seating state across all booking vendors. User privacy matches: personal passenger info (name, mobile, address, emergency info) is restricted from superadmin dashboards.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-400">
          <thead className="bg-black/20 text-xs uppercase font-semibold text-gray-500 tracking-wider">
            <tr>
              <th className="px-6 py-4 font-mono">Receipt ID</th>
              <th className="px-6 py-4">Booked Trip Package</th>
              <th className="px-6 py-4">Publishing Tour Brand</th>
              <th className="px-6 py-4">Contact Profile</th>
              <th className="px-6 py-4">Seating</th>
              <th className="px-6 py-4">Revenue Amount</th>
              <th className="px-6 py-4">State</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan="7" className="px-6 py-8 text-center text-gray-500 font-medium">Loading ledger...</td></tr>
            ) : bookings.length === 0 ? (
              <tr><td colSpan="7" className="px-6 py-8 text-center text-gray-500">No active bookings registered across the platform yet.</td></tr>
            ) : bookings.map((b) => (
              <tr key={b.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 font-mono text-xs font-semibold text-indigo-300/80">{b.booking_id}</td>
                <td className="px-6 py-4 text-sm font-bold text-gray-200">{b.trip_title}</td>
                <td className="px-6 py-4">
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-gray-500/10 text-indigo-400 border border-indigo-500/20">
                    🏢 {b.organization_name}
                  </span>
                </td>
                <td className="px-6 py-4 text-xs font-mono text-gray-400">
                  {b.user_email}
                </td>
                <td className="px-6 py-4 font-mono text-xs text-center">{b.passenger_count || 1} Pax</td>
                <td className="px-6 py-4 font-mono font-medium text-emerald-400">₹{b.total_amount?.toLocaleString()}</td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-0.5 inline-flex items-center gap-1 rounded-full text-xs font-semibold capitalize ${
                    b.booking_status === 'confirmed' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {b.booking_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Sub-Component: Platform Notifications Console
const SuperAdminNotifications = ({ superadminEmail }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        setLoading(true);
        const res = await fetch(BACKEND_URL + '/api/notifications?email=' + encodeURIComponent(superadminEmail || ''));
        if (res.ok) {
          const d = await res.json();
          setNotifications(d.notifications || []);
        }
      } catch (e) {
        console.error(e);
        toast.error('Failed to load notifications history');
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, [superadminEmail]);

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md">
      <div className="p-6 border-b border-white/10">
        <h3 className="text-base font-bold text-white">Platform System Notifications</h3>
        <p className="text-xs text-purple-300/40 font-medium">Monitor all trigger logs, new bookings, and travel broadcasts.</p>
      </div>
      <div className="p-6">
        {loading ? (
          <div className="text-center py-12 text-gray-500">
            <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <span className="text-sm font-medium">Retrieving notifications...</span>
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-12 text-gray-500 font-medium">
            <Bell className="w-8 h-8 mx-auto mb-3 stroke-1 opacity-40 text-purple-400" />
            <span>No notifications registered on the platform.</span>
          </div>
        ) : (
          <div className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-2">
            {notifications.map((notif, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-white/5 bg-white/5 hover:border-violet-500/20 transition-all duration-200">
                <div className="flex justify-between items-start gap-4">
                  <div className="space-y-1">
                    <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded bg-violet-500/20 text-violet-300 border border-violet-500/10 tracking-wider">
                      {notif.type || 'system'}
                    </span>
                    <h4 className="text-sm font-bold text-white mt-1.5">{notif.title}</h4>
                    <p className="text-xs text-gray-400 leading-relaxed whitespace-pre-line">{notif.message}</p>
                    {notif.booking_id && (
                      <div className="mt-2.5 flex items-center gap-1.5">
                        <span className="text-[10px] text-gray-500 font-medium">Booking reference context:</span>
                        <span className="text-[10px] text-violet-400 font-mono font-bold bg-violet-500/10 px-2 py-0.5 rounded border border-violet-500/15">
                          {notif.booking_id}
                        </span>
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-500 shrink-0 font-mono font-semibold">
                    {notif.created_at ? new Date(notif.created_at).toLocaleString() : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Sidebar Items matching requested system mapping
const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, component: DashboardOverview },
  { id: 'organizations', label: 'Organizations', icon: Shield, component: OrganizationsManagement },
  { id: 'admins', label: 'Admins', icon: Users, component: AdminsManagement },
  { id: 'trips', label: 'Trips', icon: Map, component: TripsManagement },
  { id: 'bookings', label: 'Bookings', icon: CreditCard, component: BookingsPlatformManagement },
  { id: 'notifications', label: 'Notifications', icon: Bell, component: SuperAdminNotifications },
];

export default function SuperAdminMain() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isNotificationsRoute = location.pathname === '/super-admin/notifications';
  const [activeTab, setActiveTab] = useState(isNotificationsRoute ? 'notifications' : 'dashboard');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (location.pathname === '/super-admin/notifications') {
      setActiveTab('notifications');
    } else {
      if (activeTab === 'notifications') {
        setActiveTab('dashboard');
      }
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'superadmin') {
      navigate('/super-admin/login');
    } else {
      setLoading(false);
    }
  }, [currentUser, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (loading) return (
    <div className="min-h-screen bg-[#08061a] flex items-center justify-center text-white">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-purple-300/60 text-sm font-medium">Loading Super Admin Console...</p>
      </div>
    </div>
  );

  const ActiveComponent = SIDEBAR_ITEMS.find(i => i.id === activeTab)?.component || DashboardOverview;

  return (
    <div className="flex h-screen text-white overflow-hidden" style={{ background: '#08061a', fontFamily: "'Inter', sans-serif" }}>
      <Toaster position="top-right" theme="dark" richColors />

      {/* Sidebar */}
      <div className="w-64 flex flex-col h-full z-20 shadow-2xl shrink-0" style={{ background: '#0e0a24', borderRight: '1px solid rgba(139,92,246,0.12)' }}>
        <div className="h-16 flex items-center px-5 shrink-0" style={{ borderBottom: '1px solid rgba(139,92,246,0.12)' }}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shadow-lg text-base"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}>
              👑
            </div>
            <div>
              <div className="font-bold text-sm text-white tracking-tight leading-none">Super Admin</div>
              <div className="text-[10px] mt-0.5 font-medium" style={{ color: 'rgba(167,139,250,0.6)' }}>Marketplace Control</div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          <p className="text-[10px] uppercase font-semibold tracking-widest px-3 pb-2 pt-1" style={{ color: 'rgba(167,139,250,0.4)' }}>Consoles</p>
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'notifications') {
                    navigate('/super-admin/notifications');
                  } else {
                    navigate('/super-admin/dashboard');
                    setActiveTab(item.id);
                  }
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer border-none`}
                style={isActive
                  ? { background: 'rgba(139,92,246,0.12)', color: '#a78bfa' }
                  : { color: 'rgba(156,163,175,0.7)', background: 'transparent' }
                }
              >
                <Icon size={17} style={{ color: isActive ? '#a78bfa' : 'rgba(107,114,128,0.8)' }} />
                {item.label}
                {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full" style={{ background: '#a78bfa' }} />}
              </button>
            );
          })}
        </div>

        <div className="p-4 shrink-0 bg-black/20" style={{ borderTop: '1px solid rgba(139,92,246,0.12)' }}>
          <div className="flex items-center gap-3 px-1 mb-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}>
              {currentUser?.email?.[0]?.toUpperCase() || 'S'}
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-semibold truncate text-gray-200">{currentUser?.email}</div>
              <div className="text-[10px] font-medium" style={{ color: 'rgba(167,139,250,0.7)' }}>Platform Administrator</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-colors text-sm font-semibold cursor-pointer border-none"
            style={{ background: 'rgba(239,68,68,0.08)', color: '#f87171', border: '1px solid rgba(239,68,68,0.12)' }}
          >
            <LogOut size={15} />
            Secure Logout
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full relative overflow-hidden" style={{ background: '#08061a' }}>
        {/* Glow Effects */}
        <div className="absolute top-[-15%] right-[-5%] w-[50%] h-[50%] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%)', filter: 'blur(80px)' }} />
        <div className="absolute bottom-[-10%] left-[-5%] w-[40%] h-[40%] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(251,191,36,0.03) 0%, transparent 70%)', filter: 'blur(80px)' }} />

        {/* Top Header */}
        <header className="h-16 flex items-center justify-between px-8 backdrop-blur-md z-10 shrink-0" style={{ borderBottom: '1px solid rgba(139,92,246,0.1)', background: 'rgba(0,0,0,0.15)' }}>
          <div>
            <h1 className="text-base font-bold text-white leading-none">
              {SIDEBAR_ITEMS.find(i => i.id === activeTab)?.label}
            </h1>
            <p className="text-[10.5px] mt-1 font-semibold" style={{ color: 'rgba(167,139,250,0.5)' }}>Platform Control Console · Under Authority</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono px-2.5 py-1 rounded-full font-bold" style={{ color: '#4ade80', background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.15)' }}>● ROOT ONLINE</span>
            <div className="flex items-center gap-2.5 pl-3" style={{ borderLeft: '1px solid rgba(139,92,246,0.12)' }}>
              <div className="text-right hidden sm:block">
                <div className="text-xs font-semibold text-gray-300">{currentUser?.email}</div>
                <div className="text-[10px] font-semibold" style={{ color: 'rgba(167,139,250,0.8)' }}>Platform Root</div>
              </div>
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg shrink-0"
                style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}>
                {currentUser?.email?.[0]?.toUpperCase() || 'S'}
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Main View */}
        <div className="flex-1 overflow-y-auto p-8 z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="h-full"
            >
              <ActiveComponent superadminEmail={currentUser?.email} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
