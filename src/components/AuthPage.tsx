import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Hotel, 
  MapPin, 
  Lock, 
  Mail, 
  Phone,
  Building2,
  Check,
  Eye,
  EyeOff,
  Upload,
  Loader2,
  Award,
  Sparkles,
  Info,
  User as UserIcon,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword
} from 'firebase/auth';
import { doc, setDoc, collection, query, where, getDocs, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import imageCompression from 'browser-image-compression';
import { auth, db, storage } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { useSystemConfig } from '../lib/useSystemConfig';
import { cn } from '../lib/utils';

type AuthMode = 'login' | 'register' | 'police-activate';

export const AuthPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { config } = useSystemConfig();
  
  // Default directly to Login mode as requested!
  const [mode, setMode] = useState<AuthMode>('login');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [locationType, setLocationType] = useState<'zone' | 'city'>('zone');
  
  // Hotel / Receptionist Specific fields
  const [hotelName, setHotelName] = useState('');
  const [licenseDocUrl, setLicenseDocUrl] = useState('');
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [address, setAddress] = useState({
    region: 'Benishangul-Gumuz',
    zone: 'Assosa Zone / አሶሳ ዞን',
    city: 'Assosa City / አሶሳ ከተማ',
    wereda: '',
    kebele: ''
  });

  // Police Pre-registration check for activation tab
  const [isPreRegistered, setIsPreRegistered] = useState(false);
  const [preRegisteredRole, setPreRegisteredRole] = useState<string>('wereda_police');
  const [preRegisteredJurisdiction, setPreRegisteredJurisdiction] = useState<any>({});

  // Auto-switch to register mode only if user is authenticated without profile
  useEffect(() => {
    if (user && !profile && mode === 'login') {
      setMode('register');
      if (user.email) setEmail(user.email);
    }
  }, [user, profile, mode]);

  // Check pre-registration on police activation tab
  useEffect(() => {
    const checkPreRegistration = async () => {
      if (email && mode === 'police-activate') {
        try {
          const q = query(collection(db, 'pre_registered_users'), where('email', '==', email.toLowerCase().trim()));
          const snapshot = await getDocs(q);
          if (!snapshot.empty) {
            const data = snapshot.docs[0].data();
            setFullName(data.fullName || '');
            setPhone(data.phoneNumber || '');
            setPreRegisteredRole(data.role || 'wereda_police');
            if (data.jurisdiction) {
              setPreRegisteredJurisdiction(data.jurisdiction);
            }
            setIsPreRegistered(true);
            setError('');
          } else {
            setIsPreRegistered(false);
          }
        } catch (err) {
          console.warn('Pre-registration check failed', err);
        }
      }
    };
    const timer = setTimeout(checkPreRegistration, 400);
    return () => clearTimeout(timer);
  }, [email, mode]);

  // Handle License / Registration Document Upload
  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingDoc(true);
      setError('');
      
      const options = {
        maxSizeMB: 0.8,
        maxWidthOrHeight: 1280,
        useWebWorker: true
      };
      
      const compressedFile = await imageCompression(file, options);
      
      // Try uploading to Firebase storage, or fallback to Data URL
      try {
        const storageRef = ref(storage, `hotel_licenses/${Date.now()}_${compressedFile.name}`);
        const snapshot = await uploadBytes(storageRef, compressedFile);
        const downloadUrl = await getDownloadURL(snapshot.ref);
        setLicenseDocUrl(downloadUrl);
      } catch (storageErr) {
        console.warn('Storage upload error, using base64 fallback:', storageErr);
        const reader = new FileReader();
        reader.onloadend = () => {
          setLicenseDocUrl(reader.result as string);
        };
        reader.readAsDataURL(compressedFile);
      }
    } catch (err: any) {
      console.error(err);
      setError('ሰነዱን ማዘጋጀት አልተቻለም፡ ' + (err.message || 'Error'));
    } finally {
      setIsUploadingDoc(false);
    }
  };

  // Handle Login & Registration
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setLoading(true);

    const cleanEmail = email.toLowerCase().trim();

    try {
      if (mode === 'login') {
        // Direct Login with credentials
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      } else if (mode === 'register') {
        // Receptionist / Hotel Self-Registration
        if (password !== confirmPassword) {
          setError('የይለፍ ቃሎች አይመሳሰሉም / Passwords do not match');
          setLoading(false);
          return;
        }

        if (password.length < 6) {
          setError('የይለፍ ቃሉ ቢያንስ 6 ፊደላት መሆን አለበት / Password must be at least 6 characters');
          setLoading(false);
          return;
        }

        if (!hotelName.trim()) {
          setError('እባክዎ የሆቴሉን ስም ያስገቡ / Please enter hotel name');
          setLoading(false);
          return;
        }

        let currentUser = auth.currentUser;
        if (!currentUser) {
          try {
            const result = await createUserWithEmailAndPassword(auth, cleanEmail, password);
            currentUser = result.user;
          } catch (createErr: any) {
            if (createErr.code === 'auth/email-already-in-use') {
              const loginResult = await signInWithEmailAndPassword(auth, cleanEmail, password);
              currentUser = loginResult.user;
            } else {
              throw createErr;
            }
          }
        }

        if (currentUser) {
          // Special admin check
          const isAdmin = cleanEmail === 'policeregion551@gmail.com';
          const userRole = isAdmin ? 'regional_police' : 'receptionist';

          const finalAddress = {
            region: 'Benishangul-Gumuz',
            zone: locationType === 'zone' ? address.zone : '',
            city: locationType === 'city' ? address.city : '',
            wereda: address.wereda || '',
            kebele: address.kebele || ''
          };

          // Save full user profile to Firestore including registered initialPassword for Admin reference
          await setDoc(doc(db, 'users', currentUser.uid), {
            uid: currentUser.uid,
            email: cleanEmail,
            fullName: fullName || hotelName || 'Hotel Admin',
            phoneNumber: phone || '',
            role: userRole,
            hotelName: hotelName.trim(),
            hotelAddress: finalAddress,
            licenseDocUrl: licenseDocUrl || '',
            initialPassword: password, // Stored as requested so Admin can assist if hotel forgets password
            password: password,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });

          setSuccessMessage('የሆቴል ምዝገባዎ በተሳካ ሁኔታ ተጠናቋል! / Hotel registration completed successfully!');
        }
      } else if (mode === 'police-activate') {
        // Police officer activation from pre-registration
        if (!isPreRegistered) {
          setError('በዚህ ኢሜል አስቀድሞ የተመዘገበ የፖሊስ አካውንት አልተገኘም፡፡ እባክዎ ክልል አድሚኑን ያነጋግሩ፡፡ / No pre-registered police account found with this email. Please contact regional admin.');
          setLoading(false);
          return;
        }

        let currentUser = auth.currentUser;
        if (!currentUser) {
          try {
            const result = await createUserWithEmailAndPassword(auth, cleanEmail, password);
            currentUser = result.user;
          } catch (createErr: any) {
            if (createErr.code === 'auth/email-already-in-use') {
              const loginResult = await signInWithEmailAndPassword(auth, cleanEmail, password);
              currentUser = loginResult.user;
            } else {
              throw createErr;
            }
          }
        }

        if (currentUser) {
          await setDoc(doc(db, 'users', currentUser.uid), {
            uid: currentUser.uid,
            email: cleanEmail,
            fullName: fullName || 'Police Officer',
            phoneNumber: phone || '',
            role: preRegisteredRole,
            policeJurisdiction: preRegisteredJurisdiction,
            initialPassword: password,
            password: password,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });

          // Clean up pre-registered document
          const q = query(collection(db, 'pre_registered_users'), where('email', '==', cleanEmail));
          const snapshot = await getDocs(q);
          snapshot.forEach(async (d) => {
            await deleteDoc(d.ref);
          });

          setSuccessMessage('የፖሊስ አካውንትዎ ነቅቷል! / Police account activated successfully!');
        }
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        setError('የተሳሳተ ኢሜል ወይም የይለፍ ቃል፡፡ እባክዎ እንደገና ይሞክሩ፡፡ / Invalid email or password.');
      } else if (err.code === 'auth/wrong-password') {
        setError('የተሳሳተ የይለፍ ቃል ገብቷል፡፡ / Incorrect password.');
      } else if (err.code === 'auth/weak-password') {
        setError('የይለፍ ቃሉ ቢያንስ 6 ፊደላት መሆን አለበት፡፡ / Password should be at least 6 characters.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('ይህ ኢሜል አስቀድሞ ተመዝግቧል፡፡ እባክዎ "ግባ" የሚለውን ይጠቀሙ፡፡ / Email already in use. Please login.');
      } else {
        setError(err.message || 'An error occurred during authentication.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex flex-col items-center justify-center p-3 sm:p-6 relative overflow-x-hidden text-slate-100">
      {/* Top Regional Color Stripes */}
      <div className="fixed top-0 left-0 w-full h-1.5 bg-gradient-to-r from-emerald-600 via-yellow-400 to-red-600 z-50 shadow-md" />
      
      {/* Subtle Background Glow Elements */}
      <div className="absolute top-10 -left-20 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 -right-20 w-80 h-80 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Authentication Card */}
      <motion.div 
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-xl bg-slate-900/95 backdrop-blur-2xl rounded-3xl border border-amber-500/30 shadow-2xl shadow-black/90 overflow-hidden relative z-10 my-4"
      >
        {/* Top Header with Official Police Logo & Radiant Gold Typography */}
        <div className="p-6 sm:p-8 bg-gradient-to-b from-slate-800/95 to-slate-900/95 border-b border-amber-500/20 text-center flex flex-col items-center">
          
          {/* Official Police Logo Container */}
          <div className="relative mb-4 group">
            <div className="absolute -inset-2 bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-600 rounded-3xl blur-md opacity-75 group-hover:opacity-100 transition duration-300"></div>
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-slate-950 border-2 border-amber-400 flex items-center justify-center overflow-hidden shadow-2xl p-1.5">
              {config.logoUrl ? (
                <img 
                  src={config.logoUrl} 
                  alt="Benishangul Gumuz Police Commission Logo" 
                  className="w-full h-full object-contain rounded-xl"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-amber-600 via-amber-700 to-slate-900 rounded-xl flex flex-col items-center justify-center text-white p-1">
                  <Shield className="w-10 h-10 sm:w-12 sm:h-12 text-yellow-300 drop-shadow" />
                  <span className="text-[9px] font-black uppercase tracking-wider text-yellow-200 mt-1">BGRP POLICE</span>
                </div>
              )}
            </div>
          </div>

          {/* Radiant Golden Amharic & English Titles */}
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 drop-shadow-md leading-tight">
            የቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን
          </h1>
          <h2 className="text-[11px] sm:text-xs font-black tracking-widest text-amber-400/90 uppercase mt-1">
            BENISHANGUL GUMUZ REGION POLICE COMMISSION
          </h2>

          {/* System Badge */}
          <div className="mt-3 inline-flex items-center px-4 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-full shadow-inner">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 mr-2 shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-amber-200">
              ቤጉ እንግዳ | Begu Engeda — የእንግዶች ቁጥጥር ሲስተም
            </span>
          </div>
        </div>

        {/* Tab Navigation (Login / Create Hotel Account / Police Activation) */}
        <div className="p-4 sm:p-6 pb-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-1.5 bg-slate-950/90 border border-slate-800 rounded-2xl">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setSuccessMessage(''); }}
              className={cn(
                "py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center space-x-1.5",
                mode === 'login'
                  ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-lg shadow-amber-500/30 font-black"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              )}
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>ግባ / Login</span>
            </button>

            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); setSuccessMessage(''); }}
              className={cn(
                "py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center space-x-1.5",
                mode === 'register'
                  ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-lg shadow-amber-500/30 font-black"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              )}
            >
              <Hotel className="w-4 h-4 shrink-0" />
              <span>ሆቴል ምዝገባ</span>
            </button>

            <button
              type="button"
              onClick={() => { setMode('police-activate'); setError(''); setSuccessMessage(''); }}
              className={cn(
                "col-span-2 sm:col-span-1 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center space-x-1.5",
                mode === 'police-activate'
                  ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-lg shadow-amber-500/30 font-black"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              )}
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span>የፖሊስ ማረጋገጫ</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 pt-2">
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-red-950/70 border border-red-500/50 text-red-200 text-xs sm:text-sm rounded-2xl mb-5 flex items-start space-x-3 shadow-md"
            >
              <div className="p-1 bg-red-500/20 rounded-full shrink-0 mt-0.5">
                <Info className="w-4 h-4 text-red-400" />
              </div>
              <p className="leading-relaxed font-medium">{error}</p>
            </motion.div>
          )}

          {successMessage && (
            <motion.div 
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-xs sm:text-sm rounded-2xl mb-5 flex items-start space-x-3 shadow-md"
            >
              <div className="p-1 bg-emerald-500/20 rounded-full shrink-0 mt-0.5">
                <Check className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="leading-relaxed font-bold">{successMessage}</p>
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            {/* 1. DIRECT LOGIN TAB */}
            {mode === 'login' && (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                onSubmit={handleAuth}
                className="space-y-4"
              >
                <div className="bg-slate-800/50 p-3.5 rounded-2xl border border-slate-700/60 mb-2">
                  <p className="text-xs text-amber-300 font-semibold flex items-center">
                    <Shield className="w-4 h-4 mr-2 text-amber-400 shrink-0" />
                    ፖሊሶች በአድሚኑ በተሰጣችሁ፤ ሆቴሎች በተመዘገባችሁበት ኢሜል/ፓስዎርድ ግቡ፡፡
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Email or Username / ኢሜል ወይም ዩዘርኔም</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. hotel@example.com or officer@bgpolice.gov.et"
                      className="w-full pl-11 pr-4 py-3 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none transition text-sm"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Password / የይለፍ ቃል</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••"
                      className="w-full pl-11 pr-11 py-3 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none transition text-sm"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black rounded-xl shadow-xl shadow-amber-500/25 transition-all flex items-center justify-center space-x-2 text-base uppercase tracking-wide disabled:opacity-50 mt-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      <span>በመግባት ላይ... / Signing in...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-5 h-5 mr-1" />
                      <span>ግባ / Sign In to System</span>
                    </>
                  )}
                </button>

                <div className="pt-3 text-center">
                  <p className="text-xs text-slate-400">
                    አዲስ ሆቴል ወይም አልጋ ቤት ነዎት?{' '}
                    <button
                      type="button"
                      onClick={() => { setMode('register'); setError(''); }}
                      className="text-amber-400 font-bold hover:underline ml-1"
                    >
                      እዚህ ተመዝገቡ (Create Hotel Account)
                    </button>
                  </p>
                </div>
              </motion.form>
            )}

            {/* 2. RECEPTIONIST / HOTEL REGISTRATION TAB */}
            {mode === 'register' && (
              <motion.form
                key="register-form"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                onSubmit={handleAuth}
                className="space-y-4 max-h-[60vh] overflow-y-auto pr-1"
              >
                <div className="bg-amber-500/10 p-3 rounded-2xl border border-amber-500/30">
                  <p className="text-xs text-amber-200 font-semibold flex items-center">
                    <Hotel className="w-4 h-4 mr-2 text-amber-400 shrink-0" />
                    የሆቴል/አልጋ ቤት ይፋዊ ምዝገባ (መረጃዎና ፋይሎች በቀጥታ ለፖሊስ ይመዘገባሉ)
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Hotel/Pension Name / የሆቴሉ ስም *</label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Grand Assosa Hotel"
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-xs sm:text-sm"
                        value={hotelName}
                        onChange={(e) => setHotelName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Manager / ሪሴፕሽን ስም *</label>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Abebe Balcha"
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-xs sm:text-sm"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Phone Number / ስልክ ቁጥር *</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="tel"
                        required
                        placeholder="0911..."
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-xs sm:text-sm"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Location Type / የአድራሻ አይነት</label>
                    <div className="flex p-1 bg-slate-950/90 border border-slate-700 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setLocationType('zone')}
                        className={cn(
                          "flex-1 py-1.5 text-xs font-bold rounded-lg transition",
                          locationType === 'zone' ? "bg-amber-500 text-slate-950 font-black" : "text-slate-400"
                        )}
                      >
                        Zone / ዞን
                      </button>
                      <button
                        type="button"
                        onClick={() => setLocationType('city')}
                        className={cn(
                          "flex-1 py-1.5 text-xs font-bold rounded-lg transition",
                          locationType === 'city' ? "bg-amber-500 text-slate-950 font-black" : "text-slate-400"
                        )}
                      >
                        City / ከተማ
                      </button>
                    </div>
                  </div>
                </div>

                {/* Location Details */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">
                      {locationType === 'zone' ? 'Zone / ዞን *' : 'City / ከተማ *'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={locationType === 'zone' ? 'e.g. Assosa Zone' : 'e.g. Assosa City'}
                      className="w-full px-3 py-2.5 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-xs"
                      value={locationType === 'zone' ? address.zone : address.city}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAddress({
                          ...address,
                          [locationType === 'zone' ? 'zone' : 'city']: val
                        });
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Wereda / ወረዳ *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Wereda 01"
                      className="w-full px-3 py-2.5 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-xs"
                      value={address.wereda}
                      onChange={(e) => setAddress({ ...address, wereda: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Kebele / ቀበሌ</label>
                    <input
                      type="text"
                      placeholder="e.g. Kebele 02"
                      className="w-full px-3 py-2.5 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-xs"
                      value={address.kebele}
                      onChange={(e) => setAddress({ ...address, kebele: e.target.value })}
                    />
                  </div>
                </div>

                {/* Trade License Upload */}
                <div className="space-y-1.5 p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300 uppercase flex items-center">
                      <FileText className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
                      Trade License / የንግድ ፈቃድ ወይም ማስረጃ ሰነድ (Optional)
                    </label>
                    {licenseDocUrl && (
                      <span className="text-[10px] text-green-400 font-bold flex items-center">
                        <Check className="w-3 h-3 mr-1" /> ተያይዟል
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <label className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl text-xs font-bold text-slate-200 cursor-pointer flex items-center transition">
                      {isUploadingDoc ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 mr-1.5" />}
                      <span>{licenseDocUrl ? 'ሰነድ ቀይር' : 'ሰነድ/ፎቶ አያይዝ'}</span>
                      <input 
                        type="file" 
                        accept="image/*,.pdf" 
                        className="hidden" 
                        onChange={handleDocUpload}
                        disabled={isUploadingDoc}
                      />
                    </label>
                    {licenseDocUrl && (
                      <span className="text-xs text-slate-400 truncate max-w-[200px]">ሰነዱ ተዘጋጅቷል</span>
                    )}
                  </div>
                </div>

                {/* Email & Password */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Login Email / ኢሜል (ለቀጣይ መግቢያ) *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. assosagrand@gmail.com"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-xs sm:text-sm"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Password / የይለፍ ቃል *</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="••••••••"
                        className="w-full pl-9 pr-9 py-2.5 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-xs sm:text-sm"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Confirm Password / ድገም *</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="••••••••"
                        className="w-full pl-9 pr-9 py-2.5 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-xs sm:text-sm"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || isUploadingDoc}
                  className="w-full py-3.5 px-6 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black rounded-xl shadow-xl shadow-amber-500/25 transition-all flex items-center justify-center space-x-2 text-sm uppercase tracking-wide disabled:opacity-50 mt-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      <span>በመመዝገብ ላይ... / Registering...</span>
                    </>
                  ) : (
                    <>
                      <Hotel className="w-4 h-4 mr-1" />
                      <span>ይመዝገቡና ይግቡ / Complete Registration</span>
                    </>
                  )}
                </button>
              </motion.form>
            )}

            {/* 3. POLICE ACTIVATION TAB */}
            {mode === 'police-activate' && (
              <motion.form
                key="police-form"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                onSubmit={handleAuth}
                className="space-y-4"
              >
                <div className="bg-amber-500/10 p-3.5 rounded-2xl border border-amber-500/30">
                  <p className="text-xs text-amber-200 font-semibold flex items-center">
                    <Shield className="w-4 h-4 mr-2 text-amber-400 shrink-0" />
                    የፖሊስ አባላት በክልል አድሚን የተመዘገባችሁበትን ኢሜል በማስገባት አካውንታችሁን አረጋግጡ፡፡
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase">Assigned Email / የተሰጣችሁ ኢሜል *</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. officer@bgpolice.gov.et"
                      className="w-full pl-11 pr-4 py-3 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-sm"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                {isPreRegistered && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-4 bg-emerald-950/80 border border-emerald-500/50 rounded-2xl space-y-1.5 text-xs text-emerald-200 shadow-md"
                  >
                    <p className="font-bold text-sm text-emerald-300 flex items-center">
                      <Check className="w-4 h-4 mr-1.5" /> የተመዘገበ የፖሊስ መረጃ ተገኝቷል!
                    </p>
                    <p><span className="font-semibold text-slate-300">ስም:</span> {fullName}</p>
                    <p><span className="font-semibold text-slate-300">ሚና (Role):</span> {preRegisteredRole.replace('_', ' ').toUpperCase()}</p>
                    {preRegisteredJurisdiction && (
                      <p><span className="font-semibold text-slate-300">የስራ ክልል:</span> {preRegisteredJurisdiction.zone || preRegisteredJurisdiction.city || preRegisteredJurisdiction.wereda || 'Regional'}</p>
                    )}
                  </motion.div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase">Set Your Password / የይለፍ ቃል ያስገቡ *</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••"
                      className="w-full pl-11 pr-11 py-3 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-sm"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black rounded-xl shadow-xl shadow-amber-500/25 transition-all flex items-center justify-center space-x-2 text-sm uppercase tracking-wide disabled:opacity-50 mt-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      <span>በማረጋገጥ ላይ...</span>
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4 mr-1" />
                      <span>አረጋግጥና ግባ / Activate Account</span>
                    </>
                  )}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Official Police Motto & Technology Center Footer */}
        <div className="p-6 bg-gradient-to-b from-slate-950 to-black border-t border-amber-500/20 text-center space-y-3">
          {/* Official Regional Police Motto in Vibrant Button / Badge Style */}
          <div className="inline-flex items-center justify-center px-5 py-2.5 bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 border border-amber-400/50 rounded-2xl shadow-lg shadow-amber-500/10">
            <Award className="w-4 h-4 text-amber-400 mr-2 shrink-0" />
            <span className="text-xs sm:text-sm font-black tracking-wide bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 bg-clip-text text-transparent">
              "በጀግንነት መጠበቅ ፤ በሰብዓዊነት ማገልገል"
            </span>
          </div>

          {/* Technology Center Credit */}
          <p className="text-[11px] font-bold text-slate-400">
            በቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን ቴክኖሎጂ ማስፋፊያና መረጃ ማዕከል የበለፀገ
          </p>
        </div>
      </motion.div>
    </div>
  );
};
