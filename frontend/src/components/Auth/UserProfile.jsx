import React, { useState, useRef, useEffect } from 'react';
import { BACKEND_URL } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { speakNotification } from '../../lib/notificationVoice';
import { MapPin } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '../ui/select';

const TABS = [
  { id: 'basic', label: 'Basic Info' },
  { id: 'travel', label: 'Travel Details' },
  { id: 'preferences', label: 'Preferences' },
];

const inputClass =
  "peer w-full px-4 pt-7 pb-2.5 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-white placeholder-gray-500";

const inputClassAbove =
  "w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-white placeholder-[#cbd5e1]/75";

const selectTriggerClass =
  "w-full px-4 py-3 h-auto bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 text-white";

const selectContentClass =
  "bg-[#1a1f30] border border-white/10 text-white animate-in fade-in-50 duration-205";

const selectItemClass =
  "focus:bg-blue-600/30 focus:text-white cursor-pointer";

const FormGroup = ({ id, label, required, children }) => (
  <div className="space-y-1.5 w-full">
    <label
      htmlFor={id}
      className="block text-xs font-bold text-gray-300 uppercase tracking-widest"
    >
      {label} {required && <span className="text-red-400">*</span>}
    </label>
    {children}
  </div>
);

const FloatField = ({ id, label, required, children }) => (
  <div className="relative">
    {children}

    <label
      htmlFor={id}
      className="absolute left-4 top-2 text-[10px] uppercase tracking-wide text-blue-300 pointer-events-none select-none"
    >
      {label} {required && <span className="text-red-400">*</span>}
    </label>
  </div>
);

const UserProfile = () => {
  const { currentUser, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  // Tab state
  const [activeTab, setActiveTab] = useState('basic');

  // Sliding tab pill refs/state
  const tabRefs = useRef([]);
  const [pillStyle, setPillStyle] = useState({
    left: 0,
    width: 0,
  });

  // Profile state
  const [displayName, setDisplayName] = useState(
    currentUser?.displayName || ''
  );

  const [phone, setPhone] = useState(
    currentUser?.phone || ''
  );

  const [location, setLocation] = useState(
    currentUser?.location || ''
  );

  const [bio, setBio] = useState(
    currentUser?.bio || ''
  );

  const [gender, setGender] = useState(
    currentUser?.gender || ''
  );

  const [age, setAge] = useState(
    currentUser?.age != null ? String(currentUser.age) : ''
  );

  const [profession, setProfession] = useState(
    currentUser?.profession || ''
  );

  const [travelPreferences, setTravelPreferences] = useState(
    currentUser?.travelPreferences || ''
  );

  const parseEmergency = (str) => {
    if (!str) return { name: '', relation: '', phone: '' };
    const nameMatch = str.match(/Name:\s*([^,|]+)/i);
    const relationMatch = str.match(/Relation:\s*([^,|]+)/i);
    const phoneMatch = str.match(/Phone:\s*(.+)$/i);
    if (nameMatch || relationMatch || phoneMatch) {
      return {
        name: nameMatch ? nameMatch[1].trim() : '',
        relation: relationMatch ? relationMatch[1].trim() : '',
        phone: phoneMatch ? phoneMatch[1].trim() : ''
      };
    }
    const parts = str.split(/[|,/]/);
    if (parts.length >= 2) {
      return {
        name: parts[0].trim(),
        relation: parts.length > 2 ? parts[1].trim() : '',
        phone: parts[parts.length - 1].trim()
      };
    }
    return { name: str, relation: '', phone: '' };
  };

  const initialErr = parseEmergency(currentUser?.emergencyContact || '');
  const [emergencyName, setEmergencyName] = useState(initialErr.name);
  const [emergencyRelation, setEmergencyRelation] = useState(initialErr.relation);
  const [emergencyPhone, setEmergencyPhone] = useState(initialErr.phone);

  const [preferredLanguage, setPreferredLanguage] = useState(
    currentUser?.preferredLanguage || 'English'
  );

  const [voiceGender, setVoiceGender] = useState(
    currentUser?.voiceGender || 'Female'
  );

  const [frequentlyVisited, setFrequentlyVisited] = useState(
    currentUser?.frequentlyVisited || ''
  );

  const [loading, setLoading] = useState(false);

  // Update sliding pill position when active tab changes
  useEffect(() => {
    const updatePillPosition = () => {
      const activeIndex = TABS.findIndex(
        (tab) => tab.id === activeTab
      );

      const el = tabRefs.current[activeIndex];

      if (el) {
        setPillStyle({
          left: el.offsetLeft,
          width: el.offsetWidth,
        });
      }
    };

    updatePillPosition();

    // Recalculate if the window size changes
    window.addEventListener('resize', updatePillPosition);

    return () => {
      window.removeEventListener('resize', updatePillPosition);
    };
  }, [activeTab]);

  // Sync form fields whenever currentUser changes
  useEffect(() => {
    if (!currentUser) return;

    setDisplayName(currentUser.displayName || '');
    setPhone(currentUser.phone || '');
    setLocation(currentUser.location || '');
    setBio(currentUser.bio || '');
    setGender(currentUser.gender || '');
    setAge(currentUser.age != null ? String(currentUser.age) : '');
    setProfession(currentUser.profession || '');
    setTravelPreferences(currentUser.travelPreferences || '');
    const parsed = parseEmergency(currentUser.emergencyContact || '');
    setEmergencyName(parsed.name);
    setEmergencyRelation(parsed.relation);
    setEmergencyPhone(parsed.phone);
    setPreferredLanguage(currentUser.preferredLanguage || 'English');
    setVoiceGender(currentUser.voiceGender || 'Female');
    setFrequentlyVisited(currentUser.frequentlyVisited || '');
  }, [currentUser]);

  // If user is not logged in, redirect them to login
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
        <div className="text-center">
          <h2 className="text-3xl font-bold mb-4">
            Not Authenticated
          </h2>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="px-6 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 transition"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (
      !displayName.trim() ||
      !phone.trim() ||
      !age.trim() ||
      !emergencyName.trim() ||
      !emergencyRelation.trim() ||
      !emergencyPhone.trim()
    ) {
      const msg =
        "Name, Phone Number, Age, and Emergency Contact details are required.";

      toast.error(msg);
      speakNotification(msg, preferredLanguage);

      return;
    }

    // Phone validation (structured checks)
    const phoneRegex = /^[+]?[0-5]?[0-9\s\-()]{7,20}$/;
    if (!phoneRegex.test(phone.replace(/\s+/g, ''))) {
      const msg = "Please enter a valid Phone Number.";
      toast.error(msg);
      speakNotification(msg, preferredLanguage);
      return;
    }
    if (!phoneRegex.test(emergencyPhone.replace(/\s+/g, ''))) {
      const msg = "Please enter a valid Emergency Phone Number.";
      toast.error(msg);
      speakNotification(msg, preferredLanguage);
      return;
    }

    setLoading(true);

    const serializedEmergency = `Name: ${emergencyName.trim()} | Relation: ${emergencyRelation.trim()} | Phone: ${emergencyPhone.trim()}`;

    try {
      const response = await fetch(
        BACKEND_URL + '/api/auth/profile',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: currentUser?.email || '',
            display_name: displayName,
            phone: phone,
            location: location,
            bio: bio,
            gender: gender,
            age: age,
            profession: profession,
            travel_preferences: travelPreferences,
            emergency_contact: serializedEmergency,
            preferred_language: preferredLanguage,
            voice_gender: voiceGender,
            frequently_visited: frequentlyVisited,
            onboarding_completed: currentUser?.onboarding_completed || false,
            city: currentUser?.city || '',
            state: currentUser?.state || '',
            country: currentUser?.country || '',
            preferred_travel_modes: currentUser?.preferred_travel_modes || [],
            travel_style: currentUser?.travel_style || '',
            favourite_trip_types: currentUser?.favourite_trip_types || [],
            eco_preference: currentUser?.eco_preference || '',
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail || 'Profile update failed'
        );
      }

      updateUser({
        displayName,
        phone,
        location,
        bio,
        gender,
        age,
        profession,
        travelPreferences,
        emergencyContact: serializedEmergency,
        preferredLanguage,
        voiceGender,
        frequentlyVisited,
      });

      const successMsg =
        "Profile updated successfully!";

      toast.success(successMsg);
      speakNotification(
        successMsg,
        preferredLanguage
      );

      navigate('/');
    } catch (err) {
      const errorMessage =
        err?.message || 'Something went wrong';

      toast.error(errorMessage);
      speakNotification(
        errorMessage,
        preferredLanguage
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const renderBasicTab = () => (
    <div className="space-y-4">
      <FormGroup
        id="displayName"
        label="Display Name"
        required
      >
        <input
          id="displayName"
          type="text"
          className={inputClassAbove}
          placeholder="e.g. ammu"
          value={displayName}
          autoComplete="name"
          maxLength={100}
          onChange={(e) =>
            setDisplayName(e.target.value)
          }
        />
      </FormGroup>

      <FormGroup
        id="phone"
        label="Phone Number"
        required
      >
        <input
          id="phone"
          type="tel"
          inputMode="tel"
          className={inputClassAbove}
          placeholder="e.g. +91 1234 567 890"
          value={phone}
          autoComplete="tel"
          maxLength={20}
          onChange={(e) =>
            setPhone(
              e.target.value.replace(
                /[^0-9+\-()\s]/g,
                ''
              )
            )
          }
        />
      </FormGroup>

      <FormGroup
        id="location"
        label="Location"
      >
        <div className="relative">
          <input
            id="location"
            type="text"
            className={inputClassAbove}
            placeholder="e.g. Vandalur, Chennai, Tamil Nadu"
            value={location}
            maxLength={150}
            onChange={(e) =>
              setLocation(e.target.value)
            }
          />
          <MapPin className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
        </div>
      </FormGroup>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5 w-full">
          <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest">
            Gender *
          </label>

          <Select
            value={gender}
            onValueChange={setGender}
          >
            <SelectTrigger
              className={selectTriggerClass}
            >
              <SelectValue placeholder="Select Gender" />
            </SelectTrigger>

            <SelectContent
              className={selectContentClass}
            >
              <SelectItem
                value="Male"
                className={selectItemClass}
              >
                Male
              </SelectItem>

              <SelectItem
                value="Female"
                className={selectItemClass}
              >
                Female
              </SelectItem>

              <SelectItem
                value="Other"
                className={selectItemClass}
              >
                Other
              </SelectItem>

              <SelectItem
                value="Prefer not to say"
                className={selectItemClass}
              >
                Prefer not to say
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <FormGroup
          id="age"
          label="Age"
          required
        >
          <input
            id="age"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            className={inputClassAbove}
            placeholder="e.g. 20"
            value={age}
            maxLength={3}
            autoComplete="off"
            onChange={(e) =>
              setAge(
                e.target.value.replace(
                  /[^0-9]/g,
                  ''
                )
              )
            }
          />
        </FormGroup>
      </div>

      <div className="space-y-1.5 w-full border-t border-white/5 pt-4 mt-2">
        <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest">
          Emergency Contact *
        </label>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1.5">
          <div className="space-y-1">
            <label htmlFor="emergencyName" className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider font-medium">
              Contact Name *
            </label>
            <input
              id="emergencyName"
              type="text"
              className={inputClassAbove}
              placeholder="e.g. John Doe"
              value={emergencyName}
              onChange={(e) => setEmergencyName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="emergencyRelation" className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider font-medium">
              Relation *
            </label>
            <input
              id="emergencyRelation"
              type="text"
              className={inputClassAbove}
              placeholder="e.g. Father"
              value={emergencyRelation}
              onChange={(e) => setEmergencyRelation(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="emergencyPhone" className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider font-medium">
              Phone Number *
            </label>
            <input
              id="emergencyPhone"
              type="tel"
              inputMode="tel"
              className={inputClassAbove}
              placeholder="e.g. +91 98765 43210"
              value={emergencyPhone}
              onChange={(e) =>
                setEmergencyPhone(
                  e.target.value.replace(
                    /[^0-9+\-()\s]/g,
                    ''
                  )
                )
              }
              required
            />
          </div>
        </div>

        <p className="text-[10px] text-gray-450 mt-2.5 flex items-center gap-1.5 font-medium">
          <span className="text-blue-400">ⓘ</span> This will be used only in case of emergency.
        </p>
      </div>
    </div>
  );

  const renderTravelTab = () => (
    <div className="space-y-4">
      <FormGroup
        id="profession"
        label="Profession"
      >
        <input
          id="profession"
          type="text"
          className={inputClassAbove}
          placeholder="e.g. Software Engineer"
          value={profession}
          maxLength={100}
          onChange={(e) =>
            setProfession(e.target.value)
          }
        />
      </FormGroup>

      <FormGroup
        id="travelPreferences"
        label="Travel Preferences"
      >
        <input
          id="travelPreferences"
          type="text"
          className={inputClassAbove}
          placeholder="e.g. Window seat, Vegetarian food"
          value={travelPreferences}
          maxLength={250}
          onChange={(e) =>
            setTravelPreferences(e.target.value)
          }
        />
      </FormGroup>

      <FormGroup
        id="frequentlyVisited"
        label="Frequently Visited Destinations"
      >
        <input
          id="frequentlyVisited"
          type="text"
          className={inputClassAbove}
          placeholder="e.g. Mumbai, Goa, Delhi"
          value={frequentlyVisited}
          maxLength={250}
          onChange={(e) =>
            setFrequentlyVisited(e.target.value)
          }
        />
      </FormGroup>
    </div>
  );

  const renderPreferencesTab = () => (
    <div className="space-y-4">
      <div className="space-y-1.5 w-full">
        <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest">
          Preferred Language
        </label>

        <Select
          value={preferredLanguage}
          onValueChange={setPreferredLanguage}
        >
          <SelectTrigger
            className={selectTriggerClass}
          >
            <SelectValue />
          </SelectTrigger>

          <SelectContent
            className={selectContentClass}
          >
            <SelectItem
              value="English"
              className={selectItemClass}
            >
              English
            </SelectItem>

            <SelectItem
              value="Hindi"
              className={selectItemClass}
            >
              Hindi / हिन्दी
            </SelectItem>

            <SelectItem
              value="Tamil"
              className={selectItemClass}
            >
              Tamil / தமிழ்
            </SelectItem>

            <SelectItem
              value="Telugu"
              className={selectItemClass}
            >
              Telugu / తెలుగు
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5 w-full">
        <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest">
          AI Voice Gender
        </label>

        <Select
          value={voiceGender}
          onValueChange={setVoiceGender}
        >
          <SelectTrigger
            className={selectTriggerClass}
          >
            <SelectValue />
          </SelectTrigger>

          <SelectContent
            className={selectContentClass}
          >
            <SelectItem
              value="Female"
              className={selectItemClass}
            >
              Female (Default)
            </SelectItem>

            <SelectItem
              value="Male"
              className={selectItemClass}
            >
              Male
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5 w-full">
        <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest">
          Bio
        </label>

        <textarea
          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition text-white resize-none placeholder-[#cbd5e1]/75"
          placeholder="Tell us a little bit about yourself..."
          rows="3"
          maxLength={500}
          value={bio}
          onChange={(e) =>
            setBio(e.target.value)
          }
        />
      </div>
    </div>
  );

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'basic':
        return renderBasicTab();

      case 'travel':
        return renderTravelTab();

      case 'preferences':
        return renderPreferencesTab();

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen text-white flex flex-col items-center px-4 pb-16 pt-[140px] relative overflow-x-hidden bg-gray-900">

      {/* Background image */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop')",
        }}
      />

      <div className="fixed inset-0 z-0 bg-black/40 backdrop-blur-sm" />

      <div className="relative z-10 w-full max-w-md mt-4 bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-3xl shadow-2xl">

        <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
          <h1 className="text-3xl font-bold tracking-tight">
            Your Dashboard
          </h1>

          <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm font-medium border border-green-500/30">
            {(currentUser?.role || 'user').toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-4 mb-6 p-4 bg-black/20 rounded-2xl border border-white/5">
          <div className="relative flex-shrink-0">
            <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-500 opacity-60 blur-md" />

            <div className="relative w-14 h-14 bg-gradient-to-tr from-blue-500 to-indigo-500 rounded-full flex items-center justify-center text-2xl font-bold shadow-lg ring-2 ring-white/20">
              {currentUser?.displayName
                ? currentUser.displayName[0].toUpperCase()
                : currentUser?.email
                  ? currentUser.email[0].toUpperCase()
                  : 'U'}
            </div>
          </div>

          <div className="min-w-0">
            <h2 className="text-lg font-semibold truncate">
              {currentUser?.displayName ||
                currentUser?.email ||
                'No email provided'}
            </h2>

            <p className="text-gray-300 text-sm truncate">
              {currentUser?.displayName
                ? currentUser?.email
                : 'Read-Only identifier'}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="relative flex items-center gap-1 mb-5 bg-black/20 p-1.5 rounded-full border border-white/5 w-full">

          {/* Sliding glass pill */}
          <div
            className="absolute top-1.5 bottom-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/30 shadow-lg transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              left: pillStyle.left,
              width: pillStyle.width,
            }}
          />

          {TABS.map((tab, i) => (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative z-10 flex-1 whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-300 ${
                activeTab === tab.id
                  ? 'text-white'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleUpdate}>
          <div className="rounded-2xl">
            {renderActiveTab()}
          </div>

          <div className="pt-6 flex items-center justify-between gap-4">
            <button
              type="submit"
              disabled={loading}
              className="btn-sheen flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium shadow-lg transition-transform transform hover:-translate-y-0.5 disabled:opacity-50"
            >
              <span className="relative z-10">
                {loading ? 'Saving...' : 'Save Changes'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="px-6 py-3 bg-red-600/20 hover:bg-red-600/40 text-red-400 border border-red-500/30 rounded-xl font-medium transition-all hover:-translate-y-0.5"
            >
              Sign Out
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserProfile;


