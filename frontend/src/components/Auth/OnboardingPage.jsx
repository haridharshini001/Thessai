import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useJsApiLoader } from "@react-google-maps/api";
import { GOOGLE_MAPS_LOADER_OPTIONS } from "@/lib/googleMapsConfig";
import { BACKEND_URL } from '../../lib/api';
import { toast } from 'sonner';
import { speakNotification } from '../../lib/notificationVoice';
import {
  Car,
  Bike,
  Zap,
  Users,
  Backpack,
  Compass,
  Coffee,
  Gem,
  Umbrella,
  Mountain,
  Footprints,
  Flame,
  Landmark,
  Trees,
  Building,
  Map,
  Tent,
  ChevronLeft,
  ChevronRight,
  Check,
  CheckCircle,
  Globe,
  Loader2,
  Plane,
  Bus
} from 'lucide-react';

const TRAVEL_MODES = [
  { id: 'Car', label: 'Car / Personal Vehicle', icon: Car, desc: 'Comfortable driving road trips' },
  { id: 'Bike', label: 'Motorcycle / Bike', icon: Bike, desc: 'Adventurous riding routes' },
  { id: 'Bus', label: 'Public Bus', icon: Bus, desc: 'Budget-friendly transit options' },
  { id: 'Train', label: 'Rail / Train', icon: TrainIcon, desc: 'Scenic regional routes' },
  { id: 'Flight', label: 'Flight', icon: Plane, desc: 'Long-distance travel speed' },
  { id: 'EV', label: 'Electric Vehicle (EV)', icon: Zap, desc: 'Eco-conscious green driving' },
  { id: 'Public Transport', label: 'Metro / Metro transit', icon: Users, desc: 'Daily local transit systems' },
];

// Helper wrapper since Lucide doesn't have a specific Train icon by that name
function TrainIcon(props) {
  return <Train {...props} />;
}

// Map train to Train icon which is already imported from lucide-react or mapped
import { Train } from 'lucide-react';

const TRAVEL_STYLES = [
  { id: 'Budget', label: 'Budget', icon: Backpack, desc: 'Save money, focus on local experiences' },
  { id: 'Balanced', label: 'Balanced', icon: Compass, desc: 'Cozy stays with smart budget compromises' },
  { id: 'Comfort', label: 'Comfort', icon: Coffee, desc: 'Excellent stays and relaxing transit' },
  { id: 'Luxury', label: 'Luxury', icon: Gem, desc: 'Premium premium stays and private experiences' },
];

const TRIP_TYPES = [
  { id: 'Beach', label: 'Beach Stay', icon: Umbrella },
  { id: 'Mountains', label: 'Mountains', icon: Mountain },
  { id: 'Wildlife', label: 'Wildlife / Safari', icon: Footprints },
  { id: 'Adventure', label: 'Adventure', icon: Flame },
  { id: 'Historical', label: 'Historical Sites', icon: Landmark },
  { id: 'Religious', label: 'Religious / Pilgrimage', icon: Building },
  { id: 'Nature', label: 'Nature Tours', icon: Trees },
  { id: 'City', label: 'City Escapes', icon: Building },
  { id: 'Road Trip', label: 'Road Trips', icon: Map },
  { id: 'Camping', label: 'Camping', icon: Tent },
];

const ECO_PREFERENCES = [
  { id: 'Very Important', label: 'Very Important', icon: '🌱', desc: 'I actively choose sustainable routes and travel modes.' },
  { id: 'Important', label: 'Important', icon: '🌿', desc: 'I care about my carbon footprint and will adapt when simple.' },
  { id: 'Neutral', label: 'Neutral', icon: '🙂', desc: 'No strong preference, but open to eco alerts.' },
  { id: 'Not a Priority', label: 'Not a priority', icon: '🚗', desc: 'I prioritize speed and budget above ecological footprints.' },
];

const COUNTRIES = [
  "India",
  "United States",
  "United Kingdom",
  "Singapore",
  "United Arab Emirates",
  "Australia",
  "Germany",
  "Canada",
];

const LANGUAGES = [
  { code: 'English', label: 'English' },
  { code: 'Hindi', label: 'हिंदी (Hindi)' },
  { code: 'Tamil', label: 'தமிழ் (Tamil)' },
  { code: 'Telugu', label: 'తెలుగు (Telugu)' },
  { code: 'Malayalam', label: 'മലയാളം (Malayalam)' },
  { code: 'Kannada', label: 'ಕನ್ನಡ (Kannada)' },
];

export const OnboardingPage = () => {
  const { currentUser, updateUser } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Form Fields
  const [formData, setFormData] = useState({
    displayName: currentUser?.displayName || currentUser?.email?.split('@')[0] || '',
    age: currentUser?.age || '',
    gender: currentUser?.gender || '',
    city: currentUser?.city || '',
    state: currentUser?.state || '',
    country: currentUser?.country || 'India',
    preferredTravelModes: currentUser?.preferred_travel_modes || [],
    travelStyle: currentUser?.travel_style || '',
    favouriteTripTypes: currentUser?.favourite_trip_types || [],
    ecoPreference: currentUser?.eco_preference || '',
    preferredLanguage: currentUser?.preferredLanguage || 'English',
  });

  // Autocomplete suggestions for city input
  const [cityInputFocus, setCityInputFocus] = useState(false);
  const [citySuggestions, setCitySuggestions] = useState([]);
  const autocompleteService = useRef(null);
  const wrapperRef = useRef(null);

  // Load Google Maps Autocomplete
  const { isLoaded } = useJsApiLoader(GOOGLE_MAPS_LOADER_OPTIONS);

  const getAutocompleteService = useCallback(() => {
    if (!autocompleteService.current && window.google?.maps?.places) {
      autocompleteService.current = new window.google.maps.places.AutocompleteService();
    }
    return autocompleteService.current;
  }, []);

  const handleCitySearch = (query) => {
    setFormData(prev => ({ ...prev, city: query }));
    if (!query.trim() || query.length < 2) {
      setCitySuggestions([]);
      return;
    }
    const service = getAutocompleteService();
    if (!service) return;
    service.getPlacePredictions(
      { input: query, types: ['(cities)'] },
      (predictions, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions) {
          setCitySuggestions(predictions);
        } else {
          setCitySuggestions([]);
        }
      }
    );
  };

  const handleSelectCitySuggestion = (prediction) => {
    const placeId = prediction.place_id;
    setCitySuggestions([]);
    setCityInputFocus(false);

    if (!window.google?.maps?.Geocoder) {
      setFormData(prev => ({
        ...prev,
        city: prediction.structured_formatting.main_text
      }));
      return;
    }

    new window.google.maps.Geocoder().geocode({ placeId }, (results, status) => {
      if (status === 'OK' && results[0]) {
        let city = "";
        let state = "";
        let country = "India";

        results[0].address_components.forEach(comp => {
          if (comp.types.includes("locality") || comp.types.includes("administrative_area_level_2") || comp.types.includes("sublocality")) {
            if (!city) city = comp.long_name;
          }
          if (comp.types.includes("administrative_area_level_1")) {
            state = comp.long_name;
          }
          if (comp.types.includes("country")) {
            country = comp.long_name;
          }
        });

        if (!city) {
          city = prediction.structured_formatting.main_text;
        }

        setFormData(prev => ({
          ...prev,
          city: city,
          state: state,
          country: country
        }));
      } else {
        setFormData(prev => ({ ...prev, city: prediction.description }));
      }
    });
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setCityInputFocus(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Multi-select helpers
  const handleToggleMode = (modeId) => {
    setFormData(prev => {
      const idx = prev.preferredTravelModes.indexOf(modeId);
      if (idx > -1) {
        return {
          ...prev,
          preferredTravelModes: prev.preferredTravelModes.filter(m => m !== modeId)
        };
      } else {
        return {
          ...prev,
          preferredTravelModes: [...prev.preferredTravelModes, modeId]
        };
      }
    });
  };

  const handleToggleTripType = (tripId) => {
    setFormData(prev => {
      const idx = prev.favouriteTripTypes.indexOf(tripId);
      if (idx > -1) {
        return {
          ...prev,
          favouriteTripTypes: prev.favouriteTripTypes.filter(t => t !== tripId)
        };
      } else {
        return {
          ...prev,
          favouriteTripTypes: [...prev.favouriteTripTypes, tripId]
        };
      }
    });
  };

  // Validation
  const validateStep1 = () => {
    if (!formData.displayName.trim()) {
      toast.error("Please enter your name.");
      return false;
    }
    const ageNum = parseInt(formData.age);
    if (isNaN(ageNum) || ageNum <= 0 || ageNum > 120) {
      toast.error("Please enter a valid age (1 - 120).");
      return false;
    }
    if (!formData.gender) {
      toast.error("Please select your gender.");
      return false;
    }
    if (!formData.city.trim()) {
      toast.error("Please enter/select your city.");
      return false;
    }
    if (!formData.country.trim()) {
      toast.error("Please enter/select your country.");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (formData.preferredTravelModes.length === 0) {
      toast.error("Please select at least one preferred mode of travel.");
      return false;
    }
    if (!formData.travelStyle) {
      toast.error("Please select your travel style.");
      return false;
    }
    if (formData.favouriteTripTypes.length === 0) {
      toast.error("Please select at least one trip type preference.");
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!formData.preferredLanguage) {
      toast.error("Please select your preferred language.");
      return false;
    }
    if (!formData.ecoPreference) {
      toast.error("Please select your eco preferences.");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  // Submit onboarding details
  const handleSubmitOnboarding = async (e) => {
    e.preventDefault();
    if (!validateStep3()) return;

    setLoading(true);

    try {
      // Build exactly structured API payload matching ProfileRequest backend model
      const payload = {
        email: currentUser.email,
        display_name: formData.displayName,
        phone: currentUser.phone || "",
        location: `${formData.city}, ${formData.state}, ${formData.country}`.trim(),
        bio: currentUser.bio || "",
        gender: formData.gender,
        age: String(formData.age),
        profession: currentUser.profession || "",
        travel_preferences: formData.preferredTravelModes.join(", "),
        emergency_contact: currentUser.emergencyContact || "",
        preferred_language: formData.preferredLanguage,
        voice_gender: currentUser.voiceGender || "Female",
        frequently_visited: currentUser.frequentlyVisited || "",
        // Onboarding specific updates
        onboarding_completed: true,
        city: formData.city,
        state: formData.state,
        country: formData.country,
        preferred_travel_modes: formData.preferredTravelModes,
        travel_style: formData.travelStyle,
        favourite_trip_types: formData.favouriteTripTypes,
        eco_preference: formData.ecoPreference
      };

      console.log("[Onboarding] Submitting onboarding cargo:", payload);

      const response = await fetch(BACKEND_URL + '/api/auth/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.detail || "Unable to save onboarding data");
      }

      // Success
      toast.success("Welcome aboard! Onboarding successfully completed.");

      // Voice greeting in matching chosen language
      const name = formData.displayName || currentUser?.email?.split('@')[0];
      const greetings = {
        'English': `Welcome ${name}! Your profile is set up. Let's explore.`,
        'Hindi': `नमस्ते ${name}! आपकी प्रोफाइल तैयार है। आइए यात्रा शुरू कुर्तें हैं।`,
        'Tamil': `வரவேற்கிறோம் ${name}! உங்கள் சுயவிவரம் முடிந்தது. வாருங்கள் திட்டமிடலாம்.`,
        'Telugu': `స్వాగతం ${name}! మీ ప్రొఫైల్ సిద్దమైంది. పర్యటన ప్రారంభిద్దాం.`,
        'Malayalam': `സ്വാഗതം ${name}! നിങ്ങളുടെ പ്രൊഫൈൽ സജ്ജമായി. യാത്രാ ആരംഭിക്കാം.`,
        'Kannada': `ಸ್ವಾಗತ ${name}! ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಪೂರ್ಣಗೊಂಡಿದೆ. ಪ್ರಯಾಣ ಪ್ರಾರಂಭಿಸೋಣ.`
      };
      
      const speechText = greetings[formData.preferredLanguage] || greetings['English'];
      speakNotification(speechText, formData.preferredLanguage);

      // Save context user local updates
      updateUser({
        displayName: formData.displayName,
        age: formData.age,
        gender: formData.gender,
        city: formData.city,
        state: formData.state,
        country: formData.country,
        preferred_travel_modes: formData.preferredTravelModes,
        travel_style: formData.travelStyle,
        favourite_trip_types: formData.favouriteTripTypes,
        eco_preference: formData.ecoPreference,
        onboarding_completed: true
      });

      // Navigate to dashboard
      navigate('/');
    } catch (err) {
      console.error("[Onboarding] Failed to submit profile:", err);
      toast.error(err.message || "Something went wrong saving preferences.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-10 flex items-center justify-center bg-gray-900 bg-opacity-95 text-white bg-[url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=2560&auto=format&fit=crop')] bg-cover bg-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-0"></div>

      <div className="relative z-10 w-full max-w-5xl m-4 grid grid-cols-1 md:grid-cols-5 gap-6">
        
        {/* Left Welcome Branding Panel */}
        <div className="md:col-span-2 hidden md:flex flex-col justify-between p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
          
          <div>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-yellow-500 to-amber-500 flex items-center justify-center mb-6 shadow-md shadow-amber-500/20">
              <Globe className="h-6 w-6 text-slate-900" />
            </div>
            
            <h1 className="text-4xl font-extrabold tracking-tight text-white mb-4 leading-tight font-outfit">
              Begin Your Journey with <br />
              <span className="bg-gradient-to-r from-yellow-400 to-amber-500 bg-clip-text text-transparent">TheesAI</span>
            </h1>
            
            <p className="text-gray-300 text-base leading-relaxed mb-6 font-medium">
              We personalize your journey planner, carbon calculator, and travel recommendations to craft the perfect balance of budget, speed, and ecological responsibility.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="h-8 w-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center font-bold text-xs text-yellow-400">01</div>
              <div>
                <p className="text-sm font-bold text-white">About You</p>
                <p className="text-xs text-gray-400">Basic details & location</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="h-8 w-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center font-bold text-xs text-yellow-400">02</div>
              <div>
                <p className="text-sm font-bold text-white font-outfit">Travel Style</p>
                <p className="text-xs text-gray-400">Preferred modes & categories</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-8 w-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center font-bold text-xs text-yellow-400">03</div>
              <div>
                <p className="text-sm font-bold text-white">Direct Personalization</p>
                <p className="text-xs text-gray-400">Language & green sustainability</p>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10 mt-6 flex justify-between items-center text-xs text-gray-400 font-semibold">
            <span>TheesAI Trip Engine v2.0</span>
            <span className="text-yellow-400">Active Setup</span>
          </div>
        </div>

        {/* Right Dynamic Form Panel */}
        <div className="md:col-span-3 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl overflow-hidden flex flex-col justify-between">
          
          {/* Progress Indicators Header */}
          <div className="p-6 border-b border-white/10 flex justify-between items-center">
            <div className="flex gap-1.5 items-center">
              <span className="text-[10px] uppercase tracking-widest font-black text-yellow-400 font-mono">Step {step} of 3</span>
              <span className="text-white/20">•</span>
              <span className="text-xs font-semibold text-gray-300">
                {step === 1 ? 'About You' : step === 2 ? 'Travel Preferences' : 'Personalize Interface'}
              </span>
            </div>
            <div className="flex gap-1">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    s === step ? 'w-8 bg-yellow-400 font-bold' : s < step ? 'w-3 bg-yellow-500/60' : 'w-2 bg-white/10'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Form Content */}
          <div className="p-8 flex-1 overflow-y-auto max-h-[60vh] no-scrollbar">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <h2 className="text-2xl font-bold tracking-tight text-white mb-2">Tell Us About Yourself</h2>
                  <p className="text-sm text-gray-400 mb-6">These basic fields help customize your routing parameters (e.g. tracking emergencies, age-based recommendations).</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest mb-1.5">Full Name</label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent outline-none transition text-white placeholder-gray-500 font-medium"
                        placeholder="John Doe"
                        value={formData.displayName}
                        onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest mb-1.5">Age</label>
                      <input
                        type="number"
                        min="1"
                        max="120"
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent outline-none transition text-white placeholder-gray-500 font-medium"
                        placeholder="e.g. 25"
                        value={formData.age}
                        onChange={(e) => setFormData(prev => ({ ...prev, age: e.target.value }))}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest mb-1.5">Gender</label>
                      <select
                        className="w-full px-4 py-3 bg-slate-800/80 border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent outline-none transition text-white font-medium cursor-pointer"
                        value={formData.gender}
                        onChange={(e) => setFormData(prev => ({ ...prev, gender: e.target.value }))}
                        required
                      >
                        <option value="" disabled className="text-gray-500 bg-slate-900">Select Gender</option>
                        <option value="Male" className="bg-slate-905">Male</option>
                        <option value="Female" className="bg-slate-905">Female</option>
                        <option value="Prefer not to say" className="bg-slate-905">Prefer not to say</option>
                      </select>
                    </div>

                    <div className="relative" ref={wrapperRef}>
                      <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest mb-1.5">Current City</label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent outline-none transition text-white placeholder-gray-500 font-medium"
                        placeholder="Type city name (e.g. Chennai)"
                        value={formData.city}
                        onChange={(e) => handleCitySearch(e.target.value)}
                        onFocus={() => setCityInputFocus(true)}
                        required
                      />
                      
                      {cityInputFocus && citySuggestions.length > 0 && (
                        <ul className="absolute z-50 w-full mt-2 bg-slate-800 border border-white/15 rounded-xl shadow-2xl py-1 max-h-48 overflow-y-auto no-scrollbar">
                          {citySuggestions.map((p) => (
                            <li
                              key={p.place_id}
                              onClick={() => handleSelectCitySuggestion(p)}
                              className="px-4 py-2.5 hover:bg-white/5 active:bg-white/10 cursor-pointer text-sm text-white font-medium transition-colors"
                            >
                              {p.description}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest mb-1.5">State / Region</label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent outline-none transition text-white placeholder-gray-500 font-medium"
                        placeholder="State name"
                        value={formData.state}
                        onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-300 uppercase tracking-widest mb-1.5">Country</label>
                      <select
                        className="w-full px-4 py-3 bg-slate-800/80 border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent outline-none transition text-white font-medium cursor-pointer"
                        value={formData.country}
                        onChange={(e) => setFormData(prev => ({ ...prev, country: e.target.value }))}
                        required
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c} className="bg-slate-900">{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-white mb-1">Set Travel Preferences</h2>
                    <p className="text-xs text-gray-400">These shape which vehicle modes are loaded by default and customize budget models.</p>
                  </div>

                  {/* Travel Modes */}
                  <div>
                    <label className="block text-xs font-black text-gray-300 uppercase tracking-widest mb-2.5">Preferred Modes of Transit (Select multiple)</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {TRAVEL_MODES.map((mode) => {
                        const Icon = mode.icon;
                        const isSelected = formData.preferredTravelModes.includes(mode.id);
                        return (
                          <div
                            key={mode.id}
                            onClick={() => handleToggleMode(mode.id)}
                            className={`p-3 rounded-xl border flex items-center gap-3.5 cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-yellow-400/10 border-yellow-400 scale-[1.01] shadow-lg shadow-yellow-400/5'
                                : 'bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/10'
                            }`}
                          >
                            <div className={`p-2 rounded-lg ${isSelected ? 'bg-yellow-405 text-slate-900 border border-yellow-300 shadow-sm' : 'bg-white/5 text-gray-350'}`}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1">
                              <p className={`text-xs font-bold ${isSelected ? 'text-yellow-400' : 'text-white'}`}>{mode.label}</p>
                              <p className="text-[10px] text-gray-400 leading-none mt-0.5">{mode.desc}</p>
                            </div>
                            {isSelected && <Check className="h-4.5 w-4.5 text-yellow-400 hover:scale-110" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Travel Style */}
                  <div>
                    <label className="block text-xs font-black text-gray-300 uppercase tracking-widest mb-2.5">Travel Class / Style (Select one)</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {TRAVEL_STYLES.map((style) => {
                        const Icon = style.icon;
                        const isSelected = formData.travelStyle === style.id;
                        return (
                          <div
                            key={style.id}
                            onClick={() => setFormData(prev => ({ ...prev, travelStyle: style.id }))}
                            className={`p-3 rounded-xl border flex flex-col items-center justify-between text-center cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-yellow-400/10 border-yellow-400 scale-[1.02] shadow-md shadow-yellow-400/5'
                                : 'bg-white/5 border-white/10 hover:border-white/25 hover:bg-white/10'
                            }`}
                          >
                            <div className={`p-2 rounded-xl mb-2 ${isSelected ? 'bg-yellow-400 text-slate-900' : 'bg-white/5 text-gray-400'}`}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <span className={`text-xs font-bold ${isSelected ? 'text-yellow-400' : 'text-white'}`}>{style.label}</span>
                            <span className="text-[9px] text-gray-400 leading-tight mt-1 truncate w-full">{style.desc}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Favourite Trip Type */}
                  <div>
                    <label className="block text-xs font-black text-gray-300 uppercase tracking-widest mb-2.5">Favourite Trip Types (Select multiple)</label>
                    <div className="flex flex-wrap gap-1.5">
                      {TRIP_TYPES.map((trip) => {
                        const Icon = trip.icon;
                        const isSelected = formData.favouriteTripTypes.includes(trip.id);
                        return (
                          <button
                            key={trip.id}
                            type="button"
                            onClick={() => handleToggleTripType(trip.id)}
                            className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 focus:outline-none ${
                              isSelected
                                ? 'bg-yellow-400/10 border-yellow-400 text-yellow-400'
                                : 'bg-white/5 border-white/10 text-gray-300 hover:border-white/20'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {trip.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-white mb-1">Eco Personalization</h2>
                    <p className="text-xs text-gray-400">Configure language navigation options and sustain eco goals.</p>
                  </div>

                  {/* Navigation Language */}
                  <div>
                    <label className="block text-xs font-black text-gray-300 uppercase tracking-widest mb-2">Preferred Voice & Guidance Language</label>
                    <select
                      className="w-full px-4 py-3 bg-slate-800/80 border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent outline-none transition text-white font-medium cursor-pointer"
                      value={formData.preferredLanguage}
                      onChange={(e) => setFormData(prev => ({ ...prev, preferredLanguage: e.target.value }))}
                      required
                    >
                      {LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code} className="bg-slate-900">{lang.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Eco Preference */}
                  <div>
                    <label className="block text-xs font-black text-gray-300 uppercase tracking-widest mb-2.5">Sustainable Travel Preference</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {ECO_PREFERENCES.map((eco) => {
                        const isSelected = formData.ecoPreference === eco.id;
                        return (
                          <div
                            key={eco.id}
                            onClick={() => setFormData(prev => ({ ...prev, ecoPreference: eco.id }))}
                            className={`p-3.5 rounded-2xl border flex items-start gap-3 cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-yellow-400/10 border-yellow-400 scale-[1.01]'
                                : 'bg-white/5 border-white/10 hover:border-white/20'
                            }`}
                          >
                            <span className="text-xl shrink-0 mt-0.5">{eco.icon}</span>
                            <div>
                              <p className={`text-xs font-bold ${isSelected ? 'text-yellow-400' : 'text-white'}`}>{eco.label}</p>
                              <p className="text-[10px] text-gray-400 leading-tight mt-1">{eco.desc}</p>
                            </div>
                            {isSelected && <CheckCircle className="h-4.5 w-4.5 text-yellow-400 shrink-0 self-center ml-auto" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-xs text-gray-400 leading-relaxed">
                    🌟 <span className="font-bold text-gray-300">Personalization Note:</span> These metrics dynamically feed into TheesAI. They pre-populate trip planners, highlight routes with lowest emission costs, and prioritize preferred stays. You can edit this configuration dynamically inside your Dashboard profile editor anytime.
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Form Actions Footer */}
          <div className="p-6 border-t border-white/10 bg-white/5 flex justify-between items-center gap-4">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1 || loading}
              className={`px-5 py-3 border border-white/10 text-white rounded-xl font-bold text-xs uppercase tracking-widest transition flex items-center gap-1.5 ${
                step === 1 ? 'opacity-35 cursor-not-allowed' : 'hover:bg-white/5'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-3 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-slate-900 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-yellow-500/20 active:translate-y-[1px] transition flex items-center gap-1.5"
              >
                Next
                <ChevronRight className="h-4 w-4 font-black" />
              </button>
            ) : (
              <button
                type="submit"
                onClick={handleSubmitOnboarding}
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-emerald-500/20 active:translate-y-[1px] transition flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Finalizing...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    Finish Onboarding
                  </>
                )}
              </button>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};

export default OnboardingPage;
