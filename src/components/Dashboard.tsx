import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  Settings, 
  LogOut, 
  Bell, 
  Search,
  Plus,
  Download,
  Printer,
  Eye,
  ShieldAlert,
  Shield,
  ChevronDown,
  Menu,
  X,
  MapPin,
  Building2,
  Hotel,
  Calendar,
  Clock,
  User as UserIcon,
  Camera,
  Upload,
  Loader2,
  ZoomIn,
  Edit2,
  Save,
  Phone,
  Mail,
  Map as MapIcon,
  Smartphone,
  ExternalLink,
  Globe,
  BookOpen,
  FolderClosed,
  Check,
  Key,
  Copy,
  Sparkles,
  Award,
  Trash2,
  Send,
  RefreshCw,
  EyeOff,
  Share2,
  CheckCheck,
  UserCheck,
  Youtube
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  orderBy, 
  limit, 
  getDocs 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import imageCompression from 'browser-image-compression';
import { auth, db, storage } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { useSystemConfig } from '../lib/useSystemConfig';
import { cn, handleFirestoreError, OperationType } from '../lib/utils';
import { format } from 'date-fns';

// --- Sub-components ---

const SidebarItem = ({ icon: Icon, label, active, onClick, badge }: any) => (
  <button
    onClick={onClick}
    className={cn(
      "w-full flex items-center px-4 py-3 rounded-2xl transition-all duration-200 group relative font-semibold text-sm select-none",
      active 
        ? "bg-gradient-to-r from-amber-600 to-amber-500 text-white shadow-lg shadow-amber-600/30 border-l-4 border-amber-300" 
        : "text-slate-400 hover:text-white hover:bg-slate-900/90 active:scale-[0.98]"
    )}
  >
    <Icon className={cn("w-5 h-5 mr-3 transition-colors shrink-0", active ? "text-white" : "text-slate-400 group-hover:text-amber-400")} />
    <span className="flex-1 text-left tracking-wide truncate">{label}</span>
    {badge && (
      <span className="flex h-5 min-w-5 px-1.5 items-center justify-center rounded-full bg-rose-600 text-[11px] font-extrabold text-white shadow-sm ring-2 ring-slate-950 animate-pulse shrink-0">
        {badge}
      </span>
    )}
  </button>
);

const StatCard = ({ label, value, icon: Icon, color, subtext }: any) => (
  <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-amber-400/50 transition-all duration-200 group flex items-center justify-between">
    <div className="space-y-1 min-w-0 pr-3">
      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider truncate">{label}</p>
      <p className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">{value}</p>
      {subtext && <p className="text-[11px] text-slate-400 font-medium truncate">{subtext}</p>}
    </div>
    <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform", color)}>
      <Icon className="w-7 h-7 text-white" />
    </div>
  </div>
);

// --- Main Dashboard ---

export const Dashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const { config, saveLogo } = useSystemConfig();
  const [activeTab, setActiveTab] = useState('overview');
  const [reports, setReports] = useState<any[]>([]);
  const [wantedPersons, setWantedPersons] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const [policeUsers, setPoliceUsers] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [preRegisteredList, setPreRegisteredList] = useState<any[]>([]);
  const [selectedHotelFolder, setSelectedHotelFolder] = useState<any>(null);
  const [selectedHotelCredentials, setSelectedHotelCredentials] = useState<any | null>(null);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'police' | 'receptionist' | 'pre_registered'>('all');
  const [editingPasswordMode, setEditingPasswordMode] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showClearPasswordMap, setShowClearPasswordMap] = useState<Record<string, boolean>>({});
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoSuccess, setLogoSuccess] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const reportsCountRef = React.useRef(0);
  const isFirstLoad = React.useRef(true);
  const [showUserModal, setShowUserModal] = useState(false);
  const [userFormData, setUserFormData] = useState({
    fullName: '',
    phoneNumber: '',
    email: '',
    password: '',
    role: 'wereda_police',
    jurisdiction: { zone: '', city: '', wereda: '', region: 'Benishangul-Gumuz', kebele: '' }
  });

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setLogoUploading(true);
      setLogoSuccess(false);

      // Read exact original image without ANY alteration, filter, or distortion
      const reader = new FileReader();
      reader.onload = async (event) => {
        const exactDataUrl = event.target?.result as string;
        if (exactDataUrl) {
          // Instantly save the exact original logo to Firestore & local storage
          await saveLogo(exactDataUrl, user?.email || 'admin');
        }
      };
      reader.readAsDataURL(file);

      // Also attempt background upload of the exact original file to Firebase Storage
      try {
        const storageRef = ref(storage, `system_logo/official_police_logo_${Date.now()}_${file.name}`);
        uploadBytes(storageRef, file).then(async (snap) => {
          const downloadUrl = await getDownloadURL(snap.ref);
          if (downloadUrl) {
            await saveLogo(downloadUrl, user?.email || 'admin');
          }
        }).catch((err) => {
          console.warn('Storage background upload:', err);
        });
      } catch (storageErr) {
        console.warn('Storage init fallback:', storageErr);
      }

      setLogoSuccess(true);
      setTimeout(() => setLogoSuccess(false), 4000);
    } catch (err: any) {
      console.error('Logo upload failed:', err);
      alert('ሎጎውን ማስገባት አልተቻለም: ' + (err.message || 'Error'));
    } finally {
      setLogoUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    if (!window.confirm('ይህንን ሎጎ ለማስወገድ እርግጠኛ ነዎት? / Are you sure you want to remove the logo?')) return;
    try {
      setLogoUploading(true);
      await saveLogo(null, user?.email || 'admin');
    } catch (err) {
      console.error(err);
    } finally {
      setLogoUploading(false);
    }
  };

  // Profile Edit State
  const [editProfileData, setEditProfileData] = useState({
    fullName: '',
    phoneNumber: '',
    hotelName: '',
    hotelAddress: { city: '', zone: '', wereda: '', region: 'Benishangul-Gumuz', kebele: '' },
    policeJurisdiction: { city: '', zone: '', region: 'Benishangul-Gumuz' }
  });

  useEffect(() => {
    if (profile) {
      setEditProfileData({
        fullName: profile.fullName || '',
        phoneNumber: profile.phoneNumber || '',
        hotelName: profile.hotelName || '',
        hotelAddress: profile.hotelAddress || { city: '', zone: '', wereda: '', region: 'Benishangul-Gumuz', kebele: '' },
        policeJurisdiction: profile.policeJurisdiction || { city: '', zone: '', region: 'Benishangul-Gumuz' }
      });
    }
  }, [profile]);

  useEffect(() => {
    if (selectedReport) {
      document.body.classList.add('report-open');
    } else {
      document.body.classList.remove('report-open');
    }
  }, [selectedReport]);

  const handleUpdateProfile = async () => {
    if (!user) return;
    try {
      setIsUploading(true);
      await updateDoc(doc(db, 'users', user.uid), {
        ...editProfileData,
        updatedAt: new Date().toISOString()
      });
      setIsEditingProfile(false);
    } catch (err) {
      console.error(err);
      alert("Failed to update profile");
    } finally {
      setIsUploading(false);
    }
  };

  // Form State
  const [formData, setFormData] = useState({
    guestName: '',
    phoneNumber: '',
    origin: '',
    purpose: '',
    nationality: '',
    roomNumber: '',
    idCardUrl: ''
  });

  const [showSuccessToast, setShowSuccessToast] = useState(false);

  useEffect(() => {
    if (!profile) return;

    let reportsQuery;
    if (profile.role === 'receptionist') {
      reportsQuery = query(
        collection(db, 'reports'),
        where('receptionistUid', '==', user?.uid)
      );
    } else if (profile.role === 'regional_police') {
      reportsQuery = query(collection(db, 'reports'));
    } else {
      // Zone/City/Wereda Police - filter by jurisdiction
      let jurisdictionKey = '';
      let jurisdictionValue = '';
      
      if (profile.role === 'zone_police') {
        jurisdictionKey = 'hotelAddress.zone';
        jurisdictionValue = profile.policeJurisdiction?.zone;
      } else if (profile.role === 'city_police') {
        jurisdictionKey = 'hotelAddress.city';
        jurisdictionValue = profile.policeJurisdiction?.city;
      } else if (profile.role === 'wereda_police') {
        jurisdictionKey = 'hotelAddress.wereda';
        jurisdictionValue = profile.policeJurisdiction?.wereda;
      }
      
      if (!jurisdictionKey || !jurisdictionValue) {
        return;
      }

      reportsQuery = query(
        collection(db, 'reports'),
        where(jurisdictionKey, '==', jurisdictionValue)
      );
    }

    const unsubReports = onSnapshot(reportsQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Sort client-side to avoid composite index requirement
      const sortedData = data.sort((a: any, b: any) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      // Notification sound for new reports
      if (!isFirstLoad.current && sortedData.length > reportsCountRef.current) {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2357/2357-preview.mp3');
        audio.play().catch(e => console.log('Audio play failed:', e));
      }
      
      reportsCountRef.current = sortedData.length;
      isFirstLoad.current = false;

      setReports(sortedData);
      
      // Real-time notifications for police (only for wanted matches)
      if (profile.role !== 'receptionist') {
        const unreadWanted = sortedData.filter((r: any) => !r.isReadByPolice && r.isWantedMatch);
        setNotifications(unreadWanted);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'reports');
    });

    const unsubWanted = onSnapshot(collection(db, 'wanted_persons'), (snapshot) => {
      setWantedPersons(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'wanted_persons');
    });

    const unsubUsers = onSnapshot(query(collection(db, 'users')), (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAllUsers(usersData);
      setPoliceUsers(usersData.filter((u: any) => ['zone_police', 'city_police', 'wereda_police'].includes(u.role)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

    const unsubPreUsers = onSnapshot(collection(db, 'pre_registered_users'), (snapshot) => {
      const preData = snapshot.docs.map(doc => ({ id: doc.id, isPreRegistered: true, ...doc.data() }));
      setPreRegisteredList(preData);
    }, (error) => {
      console.warn('pre_registered_users listener:', error);
    });

    return () => {
      unsubReports();
      unsubWanted();
      unsubUsers();
      unsubPreUsers();
    };
  }, [profile, user]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    try {
      setIsUploading(true);
      
      // Compress image heavily to fit in Firestore (target < 300KB)
      const options = {
        maxSizeMB: 0.3,
        maxWidthOrHeight: 800,
        useWebWorker: true
      };
      const compressedFile = await imageCompression(file, options);

      // Convert to Base64 string
      const reader = new FileReader();
      reader.readAsDataURL(compressedFile);
      reader.onloadend = () => {
        const base64data = reader.result as string;
        setFormData(prev => ({ ...prev, idCardUrl: base64data }));
        setIsUploading(false);
      };
    } catch (err) {
      console.error("Upload error:", err);
      alert("Failed to process image. Please try again.");
      setIsUploading(false);
    }
  };

  const handleAddReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Check for wanted match
      const isWanted = wantedPersons.some(p => 
        p.fullName.toLowerCase().includes(formData.guestName.toLowerCase())
      );

      await addDoc(collection(db, 'reports'), {
        ...formData,
        receptionistUid: user?.uid,
        hotelName: profile.hotelName,
        hotelAddress: profile.hotelAddress,
        isWantedMatch: isWanted,
        isReadByPolice: false,
        createdAt: new Date().toISOString()
      });

      setShowReportModal(false);
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 5000);
      setFormData({
        guestName: '',
        phoneNumber: '',
        origin: '',
        purpose: '',
        nationality: '',
        roomNumber: '',
        idCardUrl: ''
      });
    } catch (err) {
      console.error(err);
    }
  };

  const markAsRead = async (reportId: string) => {
    try {
      await updateDoc(doc(db, 'reports', reportId), { isReadByPolice: true });
    } catch (err) {
      console.error(err);
    }
  };

  const renderOverview = () => {
    // Prepare chart data
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return format(d, 'MMM dd');
    }).reverse();

    const chartData = last7Days.map(day => ({
      name: day,
      reports: reports.filter(r => format(new Date(r.createdAt), 'MMM dd') === day).length
    }));

    const statusData = [
      { name: 'Clear / ንጹህ', value: reports.filter(r => !r.isWantedMatch).length, color: '#10b981' },
      { name: 'Wanted / ተፈላጊ', value: reports.filter(r => r.isWantedMatch).length, color: '#ef4444' }
    ];

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          <StatCard 
            label="Total Reports / ጠቅላላ ሪፖርቶች" 
            value={reports.length} 
            icon={FileText} 
            color="bg-blue-600" 
          />
          {profile?.role === 'regional_police' && (
            <>
              <StatCard 
                label="Total Hotels / ጠቅላላ ሆቴሎች" 
                value={allUsers.filter(u => u.role === 'receptionist').length} 
                icon={Hotel} 
                color="bg-emerald-600" 
              />
              <StatCard 
                label="Police Users / የፖሊስ ተጠቃሚዎች" 
                value={allUsers.filter(u => ['zone_police', 'city_police', 'wereda_police'].includes(u.role)).length} 
                icon={Shield} 
                color="bg-amber-600" 
              />
            </>
          )}
          {profile?.role !== 'receptionist' && (
            <>
              <StatCard 
                label="Wanted Matches / የተገኙ ተፈላጊዎች" 
                value={reports.filter(r => r.isWantedMatch).length} 
                icon={ShieldAlert} 
                color="bg-red-600" 
              />
              <StatCard 
                label="Active Wanted / ንቁ ተፈላጊዎች" 
                value={wantedPersons.length} 
                icon={Users} 
                color="bg-amber-600" 
              />
              <StatCard 
                label="Unread Alerts / ያልተነበቡ ማስጠንቀቂያዎች" 
                value={notifications.length} 
                icon={Bell} 
                color="bg-indigo-600" 
              />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className={cn(
            "bg-white p-6 md:p-7 rounded-3xl border border-slate-200/90 shadow-sm",
            profile?.role === 'receptionist' ? "lg:col-span-3" : "lg:col-span-2"
          )}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Report Trends / የሪፖርት ሁኔታ</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Last 7 Days Activity / ያለፉት 7 ቀናት የእንግዶች ምዝገባ</p>
              </div>
              <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200/60 rounded-full text-xs font-bold">
                Weekly Analysis
              </span>
            </div>
            <div className="h-80 w-full min-h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: '1px solid #cbd5e1', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="reports" fill="#d97706" radius={[6, 6, 0, 0]} barSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {profile?.role !== 'receptionist' && (
            <div className="bg-white p-6 md:p-7 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">Status Distribution</h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">የሁኔታዎች ስርጭት</p>
                  </div>
                  <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-bold">
                    Real-time
                  </span>
                </div>
                <div className="h-56 w-full min-h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart cx="50%" cy="50%">
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={6}
                        dataKey="value"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="space-y-2.5 mt-4 pt-4 border-t border-slate-100">
                {statusData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 border border-slate-100">
                    <div className="flex items-center">
                      <div className="w-3.5 h-3.5 rounded-full mr-2.5 shadow-xs" style={{ backgroundColor: item.color }} />
                      <span className="text-xs font-bold text-slate-700">{item.name}</span>
                    </div>
                    <span className="text-xs font-black text-slate-900 px-2 py-0.5 bg-white rounded-lg border border-slate-200 shadow-2xs">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="p-5 md:p-6 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-50/40">
            <div>
              <h3 className="text-lg font-black text-slate-900 tracking-tight">Recent Activity / የቅርብ ጊዜ እንቅስቃሴዎች</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">የመጨረሻዎቹ የተመዘገቡ እንግዶች ዝርዝር</p>
            </div>
            {profile?.role === 'receptionist' && (
              <button 
                onClick={() => setShowReportModal(true)}
                className="w-full sm:w-auto flex items-center justify-center px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition font-bold text-xs shadow-md shadow-amber-500/20 active:scale-[0.98]"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Report / አዲስ ሪፖርት
              </button>
            )}
          </div>
          <div className="overflow-x-auto scrollbar-hide touch-pan-x">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-950 text-slate-200 text-xs font-extrabold uppercase tracking-wider">
                  <th className="px-6 py-4">Guest / እንግዳ</th>
                  <th className="px-6 py-4">Hotel / ሆቴል</th>
                  <th className="px-6 py-4">Date / ቀን</th>
                  <th className="px-6 py-4">Status / ሁኔታ</th>
                  <th className="px-6 py-4 text-center">Action / ተግባር</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {reports.slice(0, 10).map((report) => (
                  <tr key={report.id} className="hover:bg-amber-50/30 transition duration-150">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className={cn(
                          "w-10 h-10 rounded-2xl flex items-center justify-center mr-3 font-black text-white shadow-sm shrink-0",
                          (report.isWantedMatch && profile?.role !== 'receptionist') ? "bg-rose-600" : "bg-slate-800"
                        )}>
                          {report.guestName?.[0] || 'G'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 truncate">{report.guestName}</p>
                          <p className="text-xs text-slate-500 font-semibold">{report.phoneNumber || 'No phone'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-800">{report.hotelName}</p>
                      <p className="text-xs text-slate-400 font-medium">
                        {report.hotelAddress?.city || report.hotelAddress?.zone}, {report.hotelAddress?.wereda}{report.hotelAddress?.kebele ? `, ${report.hotelAddress.kebele}` : ''}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center text-xs font-semibold text-slate-600">
                        <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                        {format(new Date(report.createdAt), 'MMM dd, yyyy')}
                      </div>
                      <div className="flex items-center text-[11px] text-slate-400 font-medium mt-0.5">
                        <Clock className="w-3 h-3 mr-1 text-slate-400" />
                        {format(new Date(report.createdAt), 'HH:mm')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {(report.isWantedMatch && profile?.role !== 'receptionist') ? (
                        <span className="inline-flex items-center px-2.5 py-1 bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-extrabold rounded-full uppercase tracking-wider animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mr-1.5" />
                          Wanted Match / ተፈላጊ
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold rounded-full uppercase tracking-wider">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mr-1.5" />
                          Clear / ሰላም
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button 
                        onClick={() => {
                          setSelectedReport(report);
                          if (profile.role !== 'receptionist') markAsRead(report.id);
                        }}
                        className="p-2.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition border border-slate-200 hover:border-amber-300 shadow-2xs active:scale-[0.96]"
                        title="View Report Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          {/* Official YouTube Channel Card */}
          <div className="bg-gradient-to-br from-red-950 via-slate-950 to-red-950 p-6 md:p-7 rounded-3xl border border-red-500/40 shadow-xl text-white flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-red-600/15 rounded-full blur-2xl pointer-events-none group-hover:bg-red-600/25 transition duration-500" />
            <div>
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-red-600 rounded-2xl flex items-center justify-center mr-4 shadow-lg shadow-red-600/40 shrink-0 group-hover:scale-105 transition-transform">
                  <Youtube className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-black text-white">የፖሊስ ይፋዊ ዩቱብ ቻናል</h4>
                  <p className="text-xs text-red-400 font-bold uppercase tracking-wider">Official YouTube Channel</p>
                </div>
              </div>
              <p className="text-slate-300 text-sm mb-6 leading-relaxed">
                የክልሉ ፖሊስ ኮሚሽን ይፋዊ የዩቱብ ቻናልን ሰብስክራይብ በማድረግ ቤተሰብ ይሁኑ፤ በየጊዜው የሚለቀቁ አዳዲስ መረጃዎችን፣ የደህንነት ትምህርቶችንና ቪዲዮዎችን ይከታተሉ!
              </p>
            </div>
            <a 
              href="https://www.youtube.com/channel/UCiai-rT4Ei1G0KmSxX8n4UA" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-5 py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl font-black text-xs uppercase tracking-wider transition shadow-lg shadow-red-600/30 active:scale-[0.98] w-full sm:w-fit"
            >
              <Youtube className="w-4 h-4 mr-2" />
              Subscribe / ቤተሰብ ይሁኑ
              <ExternalLink className="w-3.5 h-3.5 ml-2 opacity-80" />
            </a>
          </div>

          {/* EFP Crime Tip App Card */}
          <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 md:p-7 rounded-3xl border border-slate-800 shadow-xl text-white flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
            <div>
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center mr-4 shadow-lg shadow-amber-500/30 shrink-0 group-hover:scale-105 transition-transform">
                  <Smartphone className="w-6 h-6 text-slate-950 font-bold" />
                </div>
                <div>
                  <h4 className="text-lg font-black text-white">EFP APP - ጥቆማ መስጫ</h4>
                  <p className="text-xs text-amber-400 font-bold uppercase tracking-wider">Police Mobile Platform</p>
                </div>
              </div>
              <p className="text-slate-300 text-sm mb-6 leading-relaxed">
                የወንጀል፣ የጠፉ ሰዎች እና የተለያዩ ጥቆማዎችን በቀላሉ ለፖሊስ ለመስጠት የሞባይል መተግበሪያውን ይጠቀሙ።
              </p>
            </div>
            <a 
              href="https://play.google.com/store/apps/details?id=guardianX.com.guardian_x" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-black text-xs uppercase tracking-wider transition shadow-lg shadow-amber-500/20 active:scale-[0.98] w-full sm:w-fit"
            >
              Download App / ያውርዱ
              <ExternalLink className="w-3.5 h-3.5 ml-2" />
            </a>
          </div>

          {/* Technology Center Card */}
          <div className="bg-gradient-to-br from-amber-700 via-amber-600 to-amber-800 p-6 md:p-7 rounded-3xl border border-amber-500/40 shadow-xl text-white flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div>
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mr-4 border border-white/30 shadow-lg shrink-0 group-hover:scale-105 transition-transform">
                  <Globe className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-black text-white">Technology Center</h4>
                  <p className="text-xs text-amber-200 font-bold uppercase tracking-wider">የቴክኖሎጂ ማስፋፊያ ማዕከል</p>
                </div>
              </div>
              <p className="text-amber-100 text-sm mb-6 leading-relaxed">
                በቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን የቴክኖሎጂ ማስፋፊያ ማዕከል የሚሰሩ የዲጂታል ፕሮጀክቶችን ይከታተሉ።
              </p>
            </div>
            <a 
              href="https://sites.google.com/view/bgpolicetechnologycenter" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-5 py-3 bg-white hover:bg-amber-50 text-slate-950 rounded-xl font-black text-xs uppercase tracking-wider transition shadow-lg shadow-black/10 active:scale-[0.98] w-full sm:w-fit"
            >
              Visit Portal / ይጎብኙ
              <ExternalLink className="w-3.5 h-3.5 ml-2 text-amber-700" />
            </a>
          </div>
        </div>
      </div>
    );
  };

  const renderUserManagement = () => {
    const receptionists = allUsers.filter(u => u.role === 'receptionist');
    const police = allUsers.filter(u => ['zone_police', 'city_police', 'wereda_police', 'regional_police'].includes(u.role));
    
    // Filter by search query
    const filterUser = (u: any) => {
      if (!userSearchQuery.trim()) return true;
      const q = userSearchQuery.toLowerCase();
      const name = (u.fullName || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const phone = (u.phoneNumber || '').toLowerCase();
      const hotel = (u.hotelName || '').toLowerCase();
      const loc = `${u.hotelAddress?.zone || ''} ${u.hotelAddress?.city || ''} ${u.hotelAddress?.wereda || ''} ${u.policeJurisdiction?.zone || ''} ${u.policeJurisdiction?.city || ''} ${u.jurisdiction?.zone || ''} ${u.jurisdiction?.city || ''} ${u.jurisdiction?.wereda || ''}`.toLowerCase();
      return name.includes(q) || email.includes(q) || phone.includes(q) || hotel.includes(q) || loc.includes(q);
    };

    const filteredPolice = police.filter(filterUser);
    const filteredReceptionists = receptionists.filter(filterUser);
    const filteredPreRegistered = preRegisteredList.filter(filterUser);

    return (
      <div className="space-y-6">
        {/* Header and Add Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-2xl font-bold text-slate-800">User Management / የተጠቃሚዎች መቆጣጠሪያ</h3>
            <p className="text-sm text-slate-500 mt-0.5">
              የሁሉንም ፖሊሶችና የሆቴል ሪሴፕሽኖች መለያና የይለፍ ቃል ይመልከቱ፣ ኮፒ አድርገው ለጠፋባቸው ይላኩ።
            </p>
          </div>
          <button 
            onClick={() => setShowUserModal(true)}
            className="flex items-center justify-center px-5 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition font-bold shadow-lg shadow-amber-100 shrink-0"
          >
            <Plus className="w-5 h-5 mr-2" />
            Pre-register Police / ፖሊስ አስቀድመህ መዝግብ
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="ስም፣ ሆቴል፣ ኢሜል፣ ስልክ ወይም አካባቢ ፈልግ (Search by name, hotel, email, phone)..."
              value={userSearchQuery}
              onChange={(e) => setUserSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition"
            />
            {userSearchQuery && (
              <button 
                onClick={() => setUserSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setUserRoleFilter('all')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition",
                userRoleFilter === 'all' ? "bg-white text-slate-800 shadow-sm" : "text-slate-600 hover:text-slate-900"
              )}
            >
              ሁሉም ({allUsers.length + preRegisteredList.length})
            </button>
            <button
              onClick={() => setUserRoleFilter('police')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition",
                userRoleFilter === 'police' ? "bg-white text-amber-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
              )}
            >
              የፖሊስ አባላት ({police.length})
            </button>
            <button
              onClick={() => setUserRoleFilter('receptionist')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition",
                userRoleFilter === 'receptionist' ? "bg-white text-amber-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
              )}
            >
              ሆቴሎች/ሪሴፕሽኖች ({receptionists.length})
            </button>
            {preRegisteredList.length > 0 && (
              <button
                onClick={() => setUserRoleFilter('pre_registered')}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center",
                  userRoleFilter === 'pre_registered' ? "bg-orange-600 text-white shadow-sm" : "text-orange-700 hover:bg-orange-100"
                )}
              >
                ቅድመ-ምዝገባ ({preRegisteredList.length})
              </button>
            )}
          </div>
        </div>

        {/* Pre-Registered Police Section (Pending Activation) */}
        {(userRoleFilter === 'all' || userRoleFilter === 'pre_registered') && filteredPreRegistered.length > 0 && (
          <div className="bg-amber-50/60 border-2 border-amber-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-amber-950 text-base">
                    ማረጋገጫ የሚጠብቁ ቅድመ-የተመዘገቡ የፖሊስ አባላት ({filteredPreRegistered.length})
                  </h4>
                  <p className="text-xs text-amber-800/80">
                    እነዚህ አባላት ወደ ሲስተሙ ገብተው እስኪያረጋግጡ ድረስ የይለፍ ቃላቸውን ኮፒ አድርገው ይላኩላቸው።
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPreRegistered.map((u: any) => {
                const pw = u.password || u.initialPassword || '';
                const isPwCopied = copiedField === `pw-${u.id}`;
                const isMsgCopied = copiedField === `msg-${u.id}`;

                return (
                  <div key={u.id} className="bg-white rounded-xl p-4 border border-amber-200 shadow-sm space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-900 text-sm">{u.fullName}</span>
                          <span className="px-2 py-0.5 bg-orange-100 text-orange-800 text-[10px] font-extrabold rounded-full">
                            Pending / በመጠባበቅ ላይ
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-semibold">{u.role?.replace('_', ' ')} • {u.jurisdiction?.zone || u.jurisdiction?.city || u.jurisdiction?.wereda}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{u.phoneNumber || 'No phone'}</p>
                      </div>
                      <button
                        onClick={() => handleDeletePreRegistered(u.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        title="Delete Pre-registration / ቅድመ-ምዝገባን ሰርዝ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-medium">ኢሜል:</span>
                        <div className="flex items-center space-x-1.5">
                          <span className="font-mono font-bold text-slate-800">{u.email}</span>
                          <button 
                            onClick={() => handleCopyEmail(u.email, u.id)}
                            className="p-1 text-slate-400 hover:text-amber-600 rounded"
                            title="Copy Email"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Password Row */}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                        <span className="text-amber-900 font-bold flex items-center">
                          <Key className="w-3.5 h-3.5 mr-1 text-amber-600" />
                          የይለፍ ቃል:
                        </span>
                        <div className="flex items-center space-x-1.5">
                          <span className="font-mono text-sm font-extrabold px-2 py-0.5 bg-amber-100 text-amber-950 rounded border border-amber-300">
                            {pw || '---'}
                          </span>
                          <button 
                            onClick={() => handleCopyPassword(pw, u.id)}
                            className={cn(
                              "px-2 py-1 rounded text-xs font-bold flex items-center transition shadow-sm",
                              isPwCopied ? "bg-green-600 text-white" : "bg-amber-600 hover:bg-amber-700 text-white"
                            )}
                            title="Copy Password / የይለፍ ቃል ኮፒ"
                          >
                            {isPwCopied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
                            {isPwCopied ? "ተገልብጧል" : "ኮፒ"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 pt-1">
                      <button
                        onClick={() => handleCopyFormattedMessage(u, u.id)}
                        className={cn(
                          "flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center border",
                          isMsgCopied 
                            ? "bg-green-50 border-green-300 text-green-700" 
                            : "bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-900"
                        )}
                      >
                        {isMsgCopied ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Send className="w-3.5 h-3.5 mr-1.5 text-amber-600" />}
                        {isMsgCopied ? "መረጃው ተገልብጧል (Send SMS)" : "ሙሉ መረጃ ለተጠቃሚው ኮፒ አድርግ"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Users Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Police Users */}
          {(userRoleFilter === 'all' || userRoleFilter === 'police') && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
                <h4 className="font-bold flex items-center text-sm md:text-base">
                  <Shield className="w-5 h-5 mr-2 text-amber-400" />
                  Police Officers / የፖሊስ አባላት ({filteredPolice.length})
                </h4>
                <span className="text-xs text-slate-300">አካውንት ያላቸው</span>
              </div>

              <div className="divide-y divide-slate-100 max-h-[650px] overflow-y-auto flex-1 custom-scrollbar">
                {filteredPolice.map((u: any) => {
                  const pw = u.password || u.initialPassword || '';
                  const isPwCopied = copiedField === `pw-${u.id}`;
                  const isMsgCopied = copiedField === `msg-${u.id}`;
                  const isEmailCopied = copiedField === `email-${u.id}`;

                  return (
                    <div key={u.id} className="p-4 hover:bg-slate-50/80 transition space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center min-w-0">
                          <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center mr-3 shrink-0 text-amber-700 font-bold">
                            <Shield className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-sm truncate">{u.fullName}</p>
                            <span className="inline-block px-2 py-0.5 bg-amber-50 text-amber-700 text-[10px] font-bold rounded uppercase">
                              {u.role?.replace('_', ' ')}
                            </span>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {u.policeJurisdiction?.zone} {u.policeJurisdiction?.city || u.policeJurisdiction?.wereda || ''}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <a href={`tel:${u.phoneNumber}`} className="text-xs font-bold text-amber-700 hover:underline block">
                            {u.phoneNumber || 'No phone'}
                          </a>
                        </div>
                      </div>

                      {/* Credentials Display Row */}
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70 space-y-2">
                        {/* Email */}
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium">ኢሜል (Email):</span>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono font-bold text-slate-800 truncate max-w-[190px]">{u.email}</span>
                            <button
                              onClick={() => handleCopyEmail(u.email, u.id)}
                              className="p-1 text-slate-400 hover:text-amber-600 rounded"
                              title="Copy Email"
                            >
                              {isEmailCopied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        {/* Password */}
                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60 text-xs">
                          <span className="text-slate-700 font-bold flex items-center">
                            <Key className="w-3.5 h-3.5 mr-1 text-amber-600" />
                            የይለፍ ቃል (Password):
                          </span>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono text-sm font-extrabold px-2.5 py-0.5 bg-amber-100/80 text-amber-950 rounded-md border border-amber-300/80 shadow-inner tracking-wider">
                              {pw || '••••••••'}
                            </span>
                            <button
                              onClick={() => handleCopyPassword(pw, u.id)}
                              className={cn(
                                "px-2.5 py-1 rounded-md text-xs font-bold flex items-center transition shadow-sm",
                                isPwCopied ? "bg-green-600 text-white" : "bg-amber-600 hover:bg-amber-700 text-white"
                              )}
                              title="Copy Password / የይለፍ ቃል ኮፒ"
                            >
                              {isPwCopied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                              {isPwCopied ? "ተገልብጧል" : "ኮፒ"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center space-x-2 pt-1">
                        <button
                          onClick={() => setSelectedHotelCredentials(u)}
                          className="flex-1 py-1.5 px-3 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-slate-700 hover:text-amber-800 rounded-lg text-xs font-bold transition flex items-center justify-center shadow-sm"
                        >
                          <Key className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                          መረጃና የይለፍ ቃል እይ
                        </button>
                        <button
                          onClick={() => handleCopyFormattedMessage(u, u.id)}
                          className={cn(
                            "py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center shadow-sm border",
                            isMsgCopied 
                              ? "bg-green-50 border-green-300 text-green-700" 
                              : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700"
                          )}
                          title="Copy Full Login Info to Send / ሙሉ መረጃ ኮፒ"
                        >
                          {isMsgCopied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Send className="w-3.5 h-3.5 mr-1 text-slate-500" />}
                          {isMsgCopied ? "ተገልብጧል" : "መልዕክት ላክ"}
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredPolice.length === 0 && (
                  <div className="p-8 text-center text-slate-400 text-sm">
                    ምንም የፖሊስ አባል አልተገኘም / No police users found
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Hotel Receptionists */}
          {(userRoleFilter === 'all' || userRoleFilter === 'receptionist') && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-amber-700 to-amber-900 text-white flex items-center justify-between">
                <h4 className="font-bold flex items-center text-sm md:text-base">
                  <Building2 className="w-5 h-5 mr-2 text-amber-300" />
                  Hotel Receptionists / የሆቴል ሪሴፕሽኖች ({filteredReceptionists.length})
                </h4>
                <span className="text-xs text-amber-200">የተመዘገቡ አልጋ ቤቶች</span>
              </div>

              <div className="divide-y divide-slate-100 max-h-[650px] overflow-y-auto flex-1 custom-scrollbar">
                {filteredReceptionists.map((u: any) => {
                  const pw = u.password || u.initialPassword || '';
                  const isPwCopied = copiedField === `pw-${u.id}`;
                  const isMsgCopied = copiedField === `msg-${u.id}`;
                  const isEmailCopied = copiedField === `email-${u.id}`;

                  return (
                    <div key={u.id} className="p-4 hover:bg-amber-50/40 transition space-y-3 group">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center min-w-0">
                          <div className="w-10 h-10 bg-amber-100/80 rounded-xl flex items-center justify-center mr-3 shrink-0 text-amber-700 font-bold">
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-sm truncate">{u.hotelName || u.fullName}</p>
                            <p className="text-xs text-slate-600 truncate">ኃላፊ/ሪሴፕሽን: {u.fullName}</p>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              {u.hotelAddress?.zone || u.hotelAddress?.city}, {u.hotelAddress?.wereda}{u.hotelAddress?.kebele ? `, ቀበሌ ${u.hotelAddress.kebele}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <a href={`tel:${u.phoneNumber}`} className="text-xs font-bold text-amber-700 hover:underline block">
                            {u.phoneNumber || 'No phone'}
                          </a>
                        </div>
                      </div>

                      {/* Credentials Display Row */}
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70 space-y-2">
                        {/* Email */}
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium">መለያ (Email):</span>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono font-bold text-slate-800 truncate max-w-[190px]">{u.email}</span>
                            <button
                              onClick={() => handleCopyEmail(u.email, u.id)}
                              className="p-1 text-slate-400 hover:text-amber-600 rounded"
                              title="Copy Email"
                            >
                              {isEmailCopied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        {/* Password */}
                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60 text-xs">
                          <span className="text-slate-700 font-bold flex items-center">
                            <Key className="w-3.5 h-3.5 mr-1 text-amber-600" />
                            የይለፍ ቃል (Password):
                          </span>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono text-sm font-extrabold px-2.5 py-0.5 bg-amber-100/90 text-amber-950 rounded-md border border-amber-300 shadow-inner tracking-wider">
                              {pw || '••••••••'}
                            </span>
                            <button
                              onClick={() => handleCopyPassword(pw, u.id)}
                              className={cn(
                                "px-2.5 py-1 rounded-md text-xs font-bold flex items-center transition shadow-sm",
                                isPwCopied ? "bg-green-600 text-white" : "bg-amber-600 hover:bg-amber-700 text-white"
                              )}
                              title="Copy Password / የይለፍ ቃል ኮፒ"
                            >
                              {isPwCopied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                              {isPwCopied ? "ተገልብጧል" : "ኮፒ"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center space-x-2 pt-1">
                        <button
                          onClick={() => setSelectedHotelCredentials(u)}
                          className="flex-1 py-1.5 px-3 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-slate-700 hover:text-amber-800 rounded-lg text-xs font-bold transition flex items-center justify-center shadow-sm"
                        >
                          <Key className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                          መረጃና የይለፍ ቃል እይ
                        </button>
                        <button
                          onClick={() => handleCopyFormattedMessage(u, u.id)}
                          className={cn(
                            "py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center shadow-sm border",
                            isMsgCopied 
                              ? "bg-green-50 border-green-300 text-green-700" 
                              : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700"
                          )}
                          title="Copy Full Login Info to Send / ሙሉ መረጃ ኮፒ"
                        >
                          {isMsgCopied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Send className="w-3.5 h-3.5 mr-1 text-slate-500" />}
                          {isMsgCopied ? "ተገልብጧል" : "መልዕክት ላክ"}
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredReceptionists.length === 0 && (
                  <div className="p-8 text-center text-slate-400 text-sm">
                    ምንም የተመዘገበ ሆቴል አልተገኘም / No hotel receptionists found
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderHotelDirectory = () => {
    if (selectedHotelFolder) {
      const hotelReports = reports.filter(r => r.receptionistUid === selectedHotelFolder.uid);
      
      return (
        <div className="space-y-6">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-500 mb-4 bg-white px-4 py-2.5 rounded-2xl border border-slate-200/80 w-fit">
            <button onClick={() => setSelectedHotelFolder(null)} className="hover:text-amber-600 transition">Hotel Directory / የአልጋ ቤቶች ማውጫ</button>
            <span className="text-slate-300">/</span>
            <span className="text-slate-700">{selectedHotelFolder.hotelAddress.city || selectedHotelFolder.hotelAddress.wereda}</span>
            <span className="text-slate-300">/</span>
            <span className="text-amber-600 font-extrabold">{selectedHotelFolder.hotelName}</span>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="p-6 bg-slate-950 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center mr-4">
                  <Hotel className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <h4 className="text-xl font-black text-white">{selectedHotelFolder.hotelName} Records</h4>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">Total Records: {hotelReports.length} / ጠቅላላ የእንግዳ መረጃዎች</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedHotelFolder(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-extrabold border border-slate-700 transition active:scale-[0.98]"
              >
                Back to Directory / ተመለስ
              </button>
            </div>
            
            <div className="divide-y divide-slate-100">
              {hotelReports.length === 0 ? (
                <div className="p-12 text-center text-slate-400 italic font-medium">No reports found for this establishment / ለዚህ አልጋ ቤት ምንም ሪፖርት አልተገኘም</div>
              ) : (
                hotelReports.map(report => (
                  <div key={report.id} className="p-4.5 hover:bg-amber-50/30 transition flex items-center justify-between group">
                    <div className="flex items-center space-x-4">
                      <div className={cn(
                        "w-10 h-10 rounded-2xl flex items-center justify-center font-black text-white shadow-2xs",
                        report.isWantedMatch ? "bg-rose-600" : "bg-slate-800"
                      )}>
                        {report.guestName?.[0] || 'G'}
                      </div>
                      <div>
                        <p className="font-extrabold text-slate-900 text-sm">{report.guestName}</p>
                        <p className="text-xs text-slate-500 font-medium">{format(new Date(report.createdAt), 'MMM dd, yyyy HH:mm')}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      {report.isWantedMatch && (
                        <span className="px-2.5 py-0.5 bg-rose-100 text-rose-700 text-[10px] font-black rounded-full animate-pulse uppercase tracking-wider">
                          WANTED MATCH
                        </span>
                      )}
                      <button 
                        onClick={() => setSelectedReport(report)}
                        className="p-2 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition border border-slate-200 shadow-2xs"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      );
    }

    let hotels = allUsers.filter(u => u.role === 'receptionist');
    
    // Filter hotels by jurisdiction for non-regional police
    if (profile?.role !== 'regional_police') {
      if (profile?.role === 'zone_police') {
        hotels = hotels.filter(h => h.hotelAddress?.zone === profile.policeJurisdiction?.zone);
      } else if (profile?.role === 'city_police') {
        hotels = hotels.filter(h => h.hotelAddress?.city === profile.policeJurisdiction?.city);
      } else if (profile?.role === 'wereda_police') {
        hotels = hotels.filter(h => h.hotelAddress?.wereda === profile.policeJurisdiction?.wereda);
      }
    }
    
    // Group hotels by Zone -> City/Wereda
    const groupedHotels: any = {};
    hotels.forEach(hotel => {
      const zone = hotel.hotelAddress?.zone || 'Unknown Zone';
      const city = hotel.hotelAddress?.city || hotel.hotelAddress?.wereda || 'Unknown Area';
      
      if (!groupedHotels[zone]) groupedHotels[zone] = {};
      if (!groupedHotels[zone][city]) groupedHotels[zone][city] = [];
      
      groupedHotels[zone][city].push(hotel);
    });

    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Establishment Directory / የአልጋ ቤቶች ማውጫ</h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">በየአድራሻቸውና በየዞናቸው የተመደቡ ሆቴሎች በፎልደር መልክ</p>
        </div>

        <div className="space-y-6">
          {Object.keys(groupedHotels).sort().map(zone => (
            <div key={zone} className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
              <div className="p-5 bg-slate-950 text-white flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center mr-3 shadow-md shadow-amber-500/20">
                    <MapPin className="w-5 h-5 text-slate-950 font-black" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-white text-base">Zone: {zone} / ዞን: {zone}</h4>
                  </div>
                </div>
                <span className="px-3 py-1 bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-extrabold rounded-full">
                  {(Object.values(groupedHotels[zone]) as any[]).reduce((acc: number, curr: any[]) => acc + curr.length, 0)} Establishments
                </span>
              </div>
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.keys(groupedHotels[zone]).sort().map(city => (
                  <div key={city} className="bg-slate-50/70 p-4.5 rounded-2xl border border-slate-200/80 hover:border-amber-300 transition-all group">
                    <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-200">
                      <div className="flex items-center">
                        <FolderClosed className="w-5 h-5 text-amber-600 mr-2" />
                        <span className="font-extrabold text-slate-900 text-sm">{city}</span>
                      </div>
                      <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.5 font-black rounded-full">
                        {groupedHotels[zone][city].length}
                      </span>
                    </div>
                    <div className="space-y-2 mt-2">
                       <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2">Establishments in {city}</p>
                       <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1 custom-scrollbar">
                        {groupedHotels[zone][city].map((hotel: any) => (
                          <div key={hotel.id} className="flex items-center justify-between p-3 rounded-xl bg-white hover:bg-amber-50/40 transition-all shadow-2xs border border-slate-200/80 hover:border-amber-300">
                            <div className="flex items-center min-w-0 pr-2">
                              <Hotel className="w-4 h-4 text-amber-600 mr-2 shrink-0" />
                              <div className="min-w-0">
                                <span className="text-xs font-extrabold text-slate-900 truncate block">{hotel.hotelName}</span>
                                <span className="text-[10px] text-slate-500 truncate block font-medium">{hotel.fullName}</span>
                              </div>
                            </div>
                            <div className="flex items-center space-x-1.5 shrink-0">
                              <button 
                                onClick={() => setSelectedHotelCredentials(hotel)}
                                className="flex items-center justify-center px-2.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/60 text-[11px] font-extrabold transition active:scale-95 shadow-2xs"
                                title="View Credentials / መረጃና የይለፍ ቃል"
                              >
                                <Key className="w-3.5 h-3.5 mr-1" />
                                <span>መረጃ</span>
                              </button>
                              <button 
                                onClick={() => setSelectedHotelFolder(hotel)}
                                className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition shadow-sm active:scale-95"
                                title="Open Folder / ሪፖርቶች ፎልደር ክፈት"
                              >
                                <FolderClosed className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          
          {Object.keys(groupedHotels).length === 0 && (
            <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/90 shadow-sm">
              <MapIcon className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="text-slate-500 font-bold">No districts found / ምንም የተመዘገቡ ወረዳዎች ወይም ከተማዎች የሉም</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderWanted = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Wanted Persons Database / የተፈላጊዎች መዝገብ</h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">የክልሉ ፖሊስ ኮሚሽን ይፋዊ የተፈላጊ ሰዎች ዝርዝር መረጃ</p>
        </div>
        {profile?.role === 'regional_police' && (
          <button 
            onClick={() => {
              setEditingWantedId(null);
              setWantedFormData({ fullName: '', description: '', photoUrl: '' });
              setShowWantedModal(true);
            }}
            className="flex items-center justify-center px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition font-extrabold text-xs shadow-md shadow-rose-600/20 active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Wanted Person / ተፈላጊ ጨምር
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {wantedPersons.map((person) => (
          <motion.div 
            key={person.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden group hover:border-amber-300 transition duration-300 flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[4/3] bg-slate-900 relative overflow-hidden flex items-center justify-center">
                {person.photoUrl ? (
                  <img 
                    src={person.photoUrl} 
                    alt={person.fullName} 
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900">
                    <UserIcon className="w-16 h-16 text-slate-600" />
                  </div>
                )}
                <div className="absolute top-3.5 right-3.5">
                  <span className="px-3 py-1 bg-rose-600 text-white text-[10px] font-black rounded-full uppercase tracking-wider shadow-lg flex items-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-white mr-1.5 animate-pulse" />
                    Wanted / ተፈላጊ
                  </span>
                </div>
              </div>
              <div className="p-6">
                <h4 className="text-lg font-black text-slate-900 mb-1 tracking-tight">{person.fullName}</h4>
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed mb-4">{person.description}</p>
              </div>
            </div>
            
            <div className="px-6 pb-6">
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div className="flex items-center text-xs font-semibold text-slate-500">
                  <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                  {format(new Date(person.createdAt), 'MMM dd, yyyy')}
                </div>
                <div className="flex items-center space-x-2">
                  {profile?.role === 'regional_police' && (
                    <>
                      <button 
                        onClick={() => {
                          setEditingWantedId(person.id);
                          setWantedFormData({
                            fullName: person.fullName,
                            description: person.description,
                            photoUrl: person.photoUrl || ''
                          });
                          setShowWantedModal(true);
                        }}
                        className="p-2 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition border border-slate-200 shadow-2xs"
                        title="Edit / ቀይር"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => handleDeleteWanted(person.id)}
                        className="p-2 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition border border-slate-200 shadow-2xs"
                        title="Delete / አጥፋ"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      {wantedPersons.length === 0 && (
        <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/90 shadow-sm">
          <ShieldAlert className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-slate-500 font-bold">No wanted persons registered / ምንም የተመዘገበ ተፈላጊ የለም</p>
        </div>
      )}
    </div>
  );

  const renderReports = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Reports Log / የእንግዶች ምዝገባ ሪፖርቶች</h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">በክልሉ ሆቴሎች የተመዘገቡ እንግዶች ሙሉ ዝርዝርና ሁኔታ</p>
        </div>
        {profile?.role === 'receptionist' && (
          <button 
            onClick={() => setShowReportModal(true)}
            className="flex items-center justify-center px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition font-extrabold text-xs shadow-md shadow-amber-500/20 active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Guest Registration / አዲስ እንግዳ መመዝገቢያ
          </button>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-4 bg-slate-50/40 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
            Total Records: {reports.length}
          </span>
        </div>
        <div className="overflow-x-auto scrollbar-hide touch-pan-x">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-950 text-slate-200 text-xs font-extrabold uppercase tracking-wider">
                <th className="px-6 py-4">Guest / እንግዳ</th>
                <th className="px-6 py-4">Hotel / ሆቴል</th>
                <th className="px-6 py-4">Date / ቀን</th>
                <th className="px-6 py-4">Status / ሁኔታ</th>
                <th className="px-6 py-4 text-center">Action / ተግባር</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-amber-50/30 transition duration-150">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className={cn(
                        "w-10 h-10 rounded-2xl flex items-center justify-center mr-3 font-black text-white shadow-sm shrink-0",
                        (report.isWantedMatch && profile?.role !== 'receptionist') ? "bg-rose-600" : "bg-slate-800"
                      )}>
                        {report.guestName?.[0] || 'G'}
                      </div>
                      <div className="min-w-0">
                        <p className="font-extrabold text-slate-900 truncate">{report.guestName}</p>
                        <p className="text-xs text-slate-500 font-semibold">{report.phoneNumber || 'No phone'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-bold text-slate-800">{report.hotelName}</p>
                    <p className="text-xs text-slate-400 font-medium">
                      {report.hotelAddress?.city || report.hotelAddress?.zone}, {report.hotelAddress?.wereda}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center text-xs font-semibold text-slate-600">
                      <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                      {format(new Date(report.createdAt), 'MMM dd, yyyy')}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {(report.isWantedMatch && profile?.role !== 'receptionist') ? (
                      <span className="inline-flex items-center px-2.5 py-1 bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-extrabold rounded-full uppercase tracking-wider animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mr-1.5" />
                        Wanted Match / ተፈላጊ
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold rounded-full uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mr-1.5" />
                        Clear / ሰላም
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button 
                      onClick={() => {
                        setSelectedReport(report);
                        if (profile.role !== 'receptionist') markAsRead(report.id);
                      }}
                      className="p-2.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition border border-slate-200 hover:border-amber-300 shadow-2xs active:scale-[0.96]"
                      title="View Report Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                    <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p className="font-bold">No reports found / ምንም ሪፖርት አልተገኘም</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Account Settings / መቼት</h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">የመለያዎን መረጃ እና የይለፍ ቃል ያስተካክሉ</p>
        </div>
        <button 
          onClick={() => setIsEditingProfile(!isEditingProfile)}
          className={cn(
            "flex items-center justify-center px-5 py-2.5 rounded-xl font-extrabold text-xs transition border shadow-2xs active:scale-[0.98]",
            isEditingProfile 
              ? "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200" 
              : "bg-slate-950 text-white border-slate-800 hover:bg-slate-900 shadow-slate-950/10"
          )}
        >
          {isEditingProfile ? <X className="w-4 h-4 mr-2" /> : <Edit2 className="w-4 h-4 mr-2 text-amber-400" />}
          {isEditingProfile ? "Cancel / ሰርዝ" : "Edit Profile / መረጃ አድስ"}
        </button>
      </div>
      
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-7 space-y-7">
        <div className="flex items-center">
          <div className="w-20 h-20 bg-slate-950 rounded-2xl border-2 border-amber-500/40 flex items-center justify-center mr-6 shadow-md shrink-0">
            <UserIcon className="w-10 h-10 text-amber-400" />
          </div>
          <div>
            <h4 className="text-2xl font-black text-slate-900">{profile?.fullName}</h4>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">{profile?.email}</p>
            <span className="inline-block mt-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-800 text-xs font-black rounded-full uppercase tracking-wider">
              {profile?.role?.replace('_', ' ')}
            </span>
          </div>
        </div>

        {isEditingProfile ? (
          <div className="space-y-6 pt-6 border-t border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700 uppercase">Full Name / ሙሉ ስም</label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
                    value={editProfileData.fullName}
                    onChange={(e) => setEditProfileData({...editProfileData, fullName: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700 uppercase">Phone Number / ስልክ ቁጥር</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input 
                    type="tel" 
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
                    value={editProfileData.phoneNumber}
                    onChange={(e) => setEditProfileData({...editProfileData, phoneNumber: e.target.value})}
                  />
                </div>
              </div>

              {profile?.role === 'receptionist' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-700 uppercase">Hotel Name / የሆቴሉ ስም</label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                      <input 
                        type="text" 
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
                        value={editProfileData.hotelName}
                        onChange={(e) => setEditProfileData({...editProfileData, hotelName: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-extrabold text-slate-700 uppercase">Location Type / የአድራሻ አይነት</label>
                      <div className="flex p-1 bg-slate-100 border border-slate-200 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setEditProfileData({
                            ...editProfileData,
                            hotelAddress: { ...editProfileData.hotelAddress, city: '' }
                          })}
                          className={cn(
                            "flex-1 py-2 text-xs font-extrabold rounded-lg transition-all",
                            !editProfileData.hotelAddress.city ? "bg-white text-amber-700 shadow-sm" : "text-slate-500"
                          )}
                        >
                          Zone / ዞን
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditProfileData({
                            ...editProfileData,
                            hotelAddress: { ...editProfileData.hotelAddress, zone: '' }
                          })}
                          className={cn(
                            "flex-1 py-2 text-xs font-extrabold rounded-lg transition-all",
                            editProfileData.hotelAddress.city ? "bg-white text-amber-700 shadow-sm" : "text-slate-500"
                          )}
                        >
                          City Admin / ከተማ አስተዳደር
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-extrabold text-slate-700 uppercase">
                          {!editProfileData.hotelAddress.city ? "Zone / ዞን" : "City / ከተማ"}
                        </label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
                          value={!editProfileData.hotelAddress.city ? editProfileData.hotelAddress.zone : editProfileData.hotelAddress.city}
                          onChange={(e) => setEditProfileData({
                            ...editProfileData, 
                            hotelAddress: { 
                              ...editProfileData.hotelAddress, 
                              [!editProfileData.hotelAddress.city ? 'zone' : 'city']: e.target.value 
                            }
                          })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-extrabold text-slate-700 uppercase">Wereda / ወረዳ</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
                          value={editProfileData.hotelAddress.wereda}
                          onChange={(e) => setEditProfileData({
                            ...editProfileData, 
                            hotelAddress: { ...editProfileData.hotelAddress, wereda: e.target.value }
                          })}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-extrabold text-slate-700 uppercase">Kebele / ቀበሌ</label>
                      <input 
                        type="text" 
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
                        value={editProfileData.hotelAddress.kebele}
                        onChange={(e) => setEditProfileData({
                          ...editProfileData, 
                          hotelAddress: { ...editProfileData.hotelAddress, kebele: e.target.value }
                        })}
                      />
                    </div>
                  </div>
                </>
              )}

              {(profile?.role === 'city_police' || profile?.role === 'zone_police') && (
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-700 uppercase">Jurisdiction / የስራ ክልል</label>
                  <div className="relative">
                    <MapIcon className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <input 
                      type="text" 
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
                      value={profile.role === 'city_police' ? editProfileData.policeJurisdiction.city : editProfileData.policeJurisdiction.zone}
                      onChange={(e) => setEditProfileData({
                        ...editProfileData, 
                        policeJurisdiction: { 
                          ...editProfileData.policeJurisdiction, 
                          [profile.role === 'city_police' ? 'city' : 'zone']: e.target.value 
                        }
                      })}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4">
              <button 
                onClick={handleUpdateProfile}
                disabled={isUploading}
                className="flex items-center px-8 py-3 bg-amber-600 text-white rounded-xl hover:bg-amber-700 transition font-black text-xs shadow-md shadow-amber-600/20 active:scale-[0.98] disabled:opacity-50"
              >
                {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Save Changes / መረጃውን አድስ
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-200">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Full Name / ሙሉ ስም</label>
              <p className="font-extrabold text-slate-900 text-sm">{profile?.fullName}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Phone Number / ስልክ ቁጥር</label>
              <p className="font-extrabold text-slate-900 text-sm">{profile?.phoneNumber || 'Not provided / አልተገለጸም'}</p>
            </div>
            {profile?.role === 'receptionist' ? (
              <>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Hotel Name / የሆቴሉ ስም</label>
                  <p className="font-extrabold text-slate-900 text-sm">{profile?.hotelName}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Address / አድራሻ</label>
                  <p className="font-extrabold text-slate-900 text-sm">
                    {profile?.hotelAddress?.city ? `City: ${profile.hotelAddress.city}` : `Zone: ${profile.hotelAddress.zone}`}, 
                    Wereda: {profile.hotelAddress.wereda},
                    Kebele: {profile.hotelAddress.kebele || 'N/A'}
                  </p>
                </div>
              </>
            ) : (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Jurisdiction / የስራ ክልል</label>
                <p className="font-extrabold text-slate-900 text-sm">
                  {profile?.policeJurisdiction?.city || profile?.policeJurisdiction?.zone || 'Regional / የክልል'}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Regional Police Admin: Official Logo Management */}
      {profile?.role === 'regional_police' && (
        <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                <Award className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">የክልሉ ፖሊስ ኮሚሽን ይፋዊ ሎጎ (Official Police Logo)</h3>
                <p className="text-xs text-slate-500 font-medium">በሎጊን ገጽና በሁሉም ተጠቃሚዎች ዳሽቦርድ ላይ የሚታየውን ይፋዊ ሎጎ ያስተዳድሩ</p>
              </div>
            </div>
            {config.logoUrl && (
              <span className="px-3.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-full flex items-center">
                <Check className="w-3.5 h-3.5 mr-1" />
                ሎጎ ተጭኗል (Active)
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Logo Preview */}
            <div className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
              <div className="w-32 h-32 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center justify-center overflow-hidden p-2 relative group">
                {config.logoUrl ? (
                  <img
                    src={config.logoUrl}
                    alt="Official Logo"
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center p-2">
                    <Shield className="w-12 h-12 text-amber-500/40 mx-auto mb-1" />
                    <span className="text-[11px] text-slate-400 font-bold">ሎጎ አልተመረጠም</span>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-slate-400 font-bold mt-3 text-center">
                የአሁኑ ይፋዊ ሎጎ እይታ (Preview)
              </p>
            </div>

            {/* Upload Controls */}
            <div className="md:col-span-2 space-y-4">
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4.5">
                <h4 className="text-xs font-black text-amber-950 uppercase tracking-wider mb-1 flex items-center">
                  <Sparkles className="w-4 h-4 mr-1.5 text-amber-600" />
                  የሎጎ አጠቃቀም መመሪያ
                </h4>
                <p className="text-xs text-amber-900 leading-relaxed font-medium">
                  ሎጎውን ከስልክዎ ወይም ከኮምፒውተርዎ ጋለሪ መርጠው ያስገቡ። ሲስተሙ ያስገቡትን ፎቶ ምንም ሳይቀይርና ጥራቱን ሳይቀንስ በሎጊን ገጽ የላይኛው ራስጌ፣ በዳሽቦርድ ሳይድባር እና በሚታተሙ የእንግዳ ሪፖርቶች ላይ በይፋ ያሳያል።
                </p>
              </div>

              {logoSuccess && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-extrabold flex items-center">
                  <Check className="w-4 h-4 mr-2 text-emerald-600" />
                  የኮሚሽኑ ይፋዊ ሎጎ በተሳካ ሁኔታ ተጭኖ በሲስተሙ ተዘርግቷል!
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center px-5 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black cursor-pointer transition shadow-md shadow-amber-600/20 active:scale-[0.98] disabled:opacity-50">
                  {logoUploading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4 mr-2" />
                  )}
                  <span>{logoUploading ? "በመጫን ላይ..." : "ሎጎ ከጋለሪ ምረጥ / Choose from Gallery"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={logoUploading}
                    className="hidden"
                  />
                </label>

                {config.logoUrl && (
                  <button
                    onClick={handleRemoveLogo}
                    disabled={logoUploading}
                    className="px-4 py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-black transition border border-rose-200 active:scale-[0.98]"
                  >
                    ሎጎ አስወግድ (Remove)
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-400 font-bold">የሚደገፉ ፎርማቶች: PNG, JPG, JPEG, WebP (ከፍተኛ ጥራት ያለው የኮሚሽኑን አርማ ይጠቀሙ)</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderManual = () => (
    <div className="max-w-4xl space-y-8 pb-12">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="bg-slate-950 p-8 text-white border-b border-slate-800">
          <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-black rounded-full uppercase tracking-wider mb-3 inline-block">
            Official System Guide
          </span>
          <h3 className="text-3xl font-black mb-2 text-white">System Manual / የሲስተሙ መመሪያ</h3>
          <p className="text-amber-400 font-bold text-sm">ቤጉ እንግዳ | Begu Engeda - Police Guest Monitoring System</p>
        </div>
        
        <div className="p-8 space-y-10">
          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">01</span>
              መግቢያ (Introduction)
            </h4>
            <p className="text-slate-600 leading-relaxed font-medium">
              "ቤጉ እንግዳ" በቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን የቴክኖሎጂ ማስፋፊያ ማዕከል የበለፀገ ሲስተም ሲሆን፣ በክልሉ ውስጥ ባሉ ሆቴሎችና የእንግዳ ማረፊያዎች የሚስተናገዱ እንግዶችን መረጃ በዘመናዊና በዲጂታል መንገድ ለመመዝገብና ለፖሊስ ሪፖርት ለማድረግ የሚያስችል መተግበሪያ ነው።
            </p>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">02</span>
              አላማ (Objective)
            </h4>
            <p className="text-slate-600 leading-relaxed font-medium">
              የሲስተሙ ዋና አላማ በክልሉ የሚንቀሳቀሱ እንግዶችን መረጃ በአንድ ማዕከል በመሰብሰብ፣ የክልሉን ሰላምና ደህንነት ይበልጥ ማጠናከርና የወንጀል መከላከል ስራን በቴክኖሎጂ የታገዘ ማድረግ ነው።
            </p>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">03</span>
              ግብ (Goal)
            </h4>
            <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4 font-medium">
              <li>በክልሉ ያሉ ሆቴሎች በሙሉ የእንግዳ ምዝገባን በዲጂታል መንገድ እንዲያከናውኑ ማድረግ።</li>
              <li>የመረጃ ልውውጥን ፍጥነትና ጥራት ማሳደግ።</li>
              <li>ተፈላጊ ወንጀለኞችን በቅጽበት መለየት የሚያስችል አሰራር መዘርጋት።</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">04</span>
              መነሻ ሁኔታ (Background)
            </h4>
            <p className="text-slate-600 leading-relaxed font-medium">
              ቀደም ሲል የነበረው የእንግዶች ምዝገባ በወረቀት (Guest Book) የሚከናወን በመሆኑ፣ መረጃው ለፖሊስ በወቅቱ የማይደርስ፣ ለስህተት የተጋለጠ፣ እና ተፈላጊ ወንጀለኞችን ለመለየት አዳጋች የነበረ በመሆኑ ይህ ሲስተም እንዲበለፅግ ሆኗል።
            </p>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">05</span>
              አጠቃቀሙ (Usage)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                <h5 className="font-extrabold text-slate-900 mb-2">ሆቴሎች</h5>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">የእንግዳውን ስም፣ ስልክ፣ አድራሻ (ወረዳን ጨምሮ) እና የመታወቂያ ፎቶ በሲስተሙ ላይ ይመዘግባሉ።</p>
              </div>
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                <h5 className="font-extrabold text-slate-900 mb-2">ወረዳ ፖሊስ</h5>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">በወረዳው ስር ያሉ ሆቴሎች የላኩትን የእንግዳ መረጃ በቀጥታ ይከታተላል።</p>
              </div>
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                <h5 className="font-extrabold text-slate-900 mb-2">ክልል/ዞን ፖሊስ</h5>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">በየደረጃው ሆኖ ወደ ክልሉ/ዞኑ የገቡ እንግዶችን መረጃ በበላይነት ይከታተላል።</p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">06</span>
              አሰራሩ (Procedure)
            </h4>
            <div className="space-y-3 text-slate-700 font-medium text-sm">
              <div className="flex items-start p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="w-7 h-7 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 shrink-0 text-xs shadow-2xs">1</div>
                <p className="mt-0.5">እንግዳው ሆቴል ሲደርስ ሪሴፕሽኑ የወረዳ አድራሻን ጨምሮ መረጃውን በሲስተሙ ላይ ይሞላል።</p>
              </div>
              <div className="flex items-start p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="w-7 h-7 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 shrink-0 text-xs shadow-2xs">2</div>
                <p className="mt-0.5">ሲስተሙ መረጃውን ከተፈላጊዎች መዝገብ ጋር በራሱ ያመሳክራል።</p>
              </div>
              <div className="flex items-start p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="w-7 h-7 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 shrink-0 text-xs shadow-2xs">3</div>
                <p className="mt-0.5">መረጃው በሞላው አድራሻ (ወረዳ) መሰረት ለሚመለከተው የወረዳ ፖሊስ እና ለበላይ አካላት ወዲያውኑ ይደርሳል።</p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">07</span>
              ጥቅሙ (Benefits)
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { t: 'ፈጣን መረጃ', d: 'መረጃው በሰከንዶች ውስጥ ይደርሳል' },
                { t: 'ደህንነት', d: 'ተፈላጊዎችን ወዲያውኑ ይለያል' },
                { t: 'ወጪ መቀነስ', d: 'ወረቀትና ጉልበት ይቆጥባል' },
                { t: 'ትክክለኛነት', d: 'የተሟላ የመረጃ ክምችት ይፈጥራል' }
              ].map(item => (
                <div key={item.t} className="text-center p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="font-black text-amber-700 text-sm mb-1">{item.t}</div>
                  <div className="text-xs text-slate-500 font-medium">{item.d}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">08</span>
              የሚያስፈልገው (Requirements)
            </h4>
            <div className="flex flex-wrap gap-2.5">
              {['ስማርት ስልክ', 'ኮምፒውተር', 'ኢንተርኔት', 'የመረጃ ባለሙያ', 'የወረዳ ፖሊስ ኃይል'].map(tag => (
                <span key={tag} className="px-4 py-2 bg-slate-100 border border-slate-200 text-slate-800 rounded-xl text-xs font-black">
                  {tag}
                </span>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">09</span>
              የሚመለከታቸው አካላት (Stakeholders)
            </h4>
            <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4 font-medium">
              <li>የቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን</li>
              <li>የዞን፣ የከተማ እና የወረዳ ፖሊስ መምሪያዎች</li>
              <li>በክልሉ ያሉ ሆቴሎች፣ ሎጆችና የእንግዳ ማረፊያዎች</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );

  const [showWantedModal, setShowWantedModal] = useState(false);
  const [editingWantedId, setEditingWantedId] = useState<string | null>(null);
  const [wantedFormData, setWantedFormData] = useState({
    fullName: '',
    description: '',
    photoUrl: ''
  });

  const handleAddWanted = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingWantedId) {
        await updateDoc(doc(db, 'wanted_persons', editingWantedId), {
          ...wantedFormData,
          updatedAt: new Date().toISOString()
        });
      } else {
        await addDoc(collection(db, 'wanted_persons'), {
          ...wantedFormData,
          postedBy: user?.uid,
          createdAt: new Date().toISOString()
        });
      }
      setShowWantedModal(false);
      setEditingWantedId(null);
      setWantedFormData({ fullName: '', description: '', photoUrl: '' });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteWanted = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wanted person? / ይህንን ተፈላጊ ሰው ለማጥፋት እርግጠኛ ነዎት?')) return;
    try {
      await deleteDoc(doc(db, 'wanted_persons', id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegisterPolice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsUploading(true);
      
      const preUserRef = collection(db, 'pre_registered_users');
      const q = query(preUserRef, where('email', '==', userFormData.email.toLowerCase()));
      const existing = await getDocs(q);
      
      if (!existing.empty) {
        alert("A user with this email is already pre-registered! / በዚህ ኢሜል የተመዘገበ ተጠቃሚ ቀድሞም አለ!");
        return;
      }

      // Ensure jurisdiction is set correctly based on role
      const cleanJurisdiction = {
        region: 'Benishangul-Gumuz',
        zone: userFormData.role === 'zone_police' ? userFormData.jurisdiction.zone : '',
        city: userFormData.role === 'city_police' ? userFormData.jurisdiction.city : '',
        wereda: userFormData.role === 'wereda_police' ? userFormData.jurisdiction.wereda : '',
        kebele: userFormData.jurisdiction.kebele || ''
      };

      await addDoc(collection(db, 'pre_registered_users'), {
        ...userFormData,
        email: userFormData.email.toLowerCase(),
        jurisdiction: cleanJurisdiction,
        createdAt: new Date().toISOString(),
        createdBy: user?.uid
      });

      setShowUserModal(false);
      setUserFormData({
        fullName: '',
        phoneNumber: '',
        email: '',
        password: '',
        role: 'wereda_police',
        jurisdiction: { zone: '', city: '', wereda: '', region: 'Benishangul-Gumuz', kebele: '' }
      });
      alert("Police user pre-registered! Tell them to go to 'Register', enter their email, and the system will handle the rest. / ፖሊሱ ተመዝግቧል! ወደ 'Register' በመሄድ ኢሜላቸውን እንዲሞሉ ይንገሯቸው።");
    } catch (err) {
      console.error(err);
      alert("Failed to register user");
    } finally {
      setIsUploading(false);
    }
  };

  const handleCopyPassword = (pw: string, id?: string) => {
    if (!pw) {
      alert("ምንም የተመዘገበ የይለፍ ቃል የለም! / No password found!");
      return;
    }
    navigator.clipboard.writeText(pw);
    if (id) {
      setCopiedField(`pw-${id}`);
      setTimeout(() => setCopiedField(null), 2500);
    } else {
      setCopiedPassword(true);
      setTimeout(() => setCopiedPassword(false), 2500);
    }
  };

  const handleCopyEmail = (email: string, id?: string) => {
    if (!email) return;
    navigator.clipboard.writeText(email);
    if (id) {
      setCopiedField(`email-${id}`);
      setTimeout(() => setCopiedField(null), 2500);
    }
  };

  const generateShareMessage = (u: any) => {
    const isHotel = u.role === 'receptionist';
    const roleTitle = isHotel 
      ? `የሆቴል/ማረፊያ ሪሴፕሽን (${u.hotelName || u.fullName})` 
      : `የፖሊስ አባል (${u.role?.replace('_', ' ') || 'Police'})`;
    const loc = isHotel
      ? `${u.hotelAddress?.zone || u.hotelAddress?.city || ''}, ${u.hotelAddress?.wereda || ''}`
      : `${u.policeJurisdiction?.zone || u.policeJurisdiction?.city || u.jurisdiction?.zone || u.jurisdiction?.city || u.jurisdiction?.wereda || 'Benishangul-Gumuz'}`;
    const pw = u.password || u.initialPassword || '(የይለፍ ቃል አልተገኘም)';

    return `👮‍♂️ የቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን
የእንግዶችና ተፈላጊዎች መቆጣጠሪያ ሲስተም
━━━━━━━━━━━━━━━━━━━━
👤 ስም: ${u.fullName}
🏢 ድርሻ/ተቋም: ${roleTitle}
📍 አድራሻ/ክልል: ${loc}
📞 ስልክ: ${u.phoneNumber || 'N/A'}
🌐 መግቢያ ድረ-ገጽ: ${window.location.origin}
📧 መለያ (Email): ${u.email}
🔑 የይለፍ ቃል (Password): ${pw}
━━━━━━━━━━━━━━━━━━━━
⚠️ ማሳሰቢያ፡ ይህንን መረጃ ተጠቅመው ወደ ሲስተሙ በመግባት ስራዎን ማከናወን ይችላሉ።`;
  };

  const handleCopyFormattedMessage = (u: any, id?: string) => {
    const text = generateShareMessage(u);
    navigator.clipboard.writeText(text);
    if (id) {
      setCopiedField(`msg-${id}`);
      setTimeout(() => setCopiedField(null), 3000);
    } else {
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 3000);
    }
  };

  const handleUpdateUserPassword = async (targetUser: any, newPass: string) => {
    if (!newPass || newPass.trim().length < 6) {
      alert("የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት! / Password must be at least 6 characters!");
      return;
    }
    try {
      setIsUpdatingPassword(true);
      const cleanPass = newPass.trim();
      if (targetUser.isPreRegistered) {
        await updateDoc(doc(db, 'pre_registered_users', targetUser.id), {
          password: cleanPass,
          initialPassword: cleanPass
        });
      } else {
        await updateDoc(doc(db, 'users', targetUser.id), {
          password: cleanPass,
          initialPassword: cleanPass,
          updatedAt: new Date().toISOString()
        });
      }
      setSelectedHotelCredentials((prev: any) => prev ? { ...prev, password: cleanPass, initialPassword: cleanPass } : null);
      alert("የይለፍ ቃል በተሳካ ሁኔታ ተቀይሯል! / Password updated successfully!");
      setEditingPasswordMode(false);
      setNewPasswordInput('');
    } catch (err: any) {
      console.error(err);
      alert("የይለፍ ቃል መቀየር አልተቻለም: " + (err.message || 'Error'));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleDeletePreRegistered = async (id: string) => {
    if (!window.confirm('ይህንን ቅድመ-ምዝገባ መሰረዝ እርግጠኛ ነዎት? / Are you sure you want to delete this pre-registration?')) return;
    try {
      await deleteDoc(doc(db, 'pre_registered_users', id));
    } catch (err: any) {
      console.error(err);
      alert('መሰረዝ አልተቻለም: ' + err.message);
    }
  };

  return (

    <div className="min-h-screen bg-slate-900/5 flex font-sans antialiased text-slate-900">
      {/* Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            {/* Mobile Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              className="fixed lg:relative z-50 w-72 h-screen bg-slate-950 border-r border-slate-800/80 flex flex-col shadow-2xl text-slate-200"
            >
            <div className="p-6 border-b border-slate-800/80 bg-slate-950/60">
              <div className="flex items-center space-x-3 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                  {config.logoUrl ? (
                    <img
                      src={config.logoUrl}
                      alt="Police Logo"
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Shield className="w-7 h-7 text-amber-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <h1 className="text-base font-extrabold text-white leading-tight">ቤንሻንጉል ጉሙዝ</h1>
                  <p className="text-xs font-bold text-amber-400 truncate">ፖሊስ ኮሚሽን</p>
                </div>
              </div>
              <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-800/60">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Guest Monitoring</span>
                <span className="inline-flex items-center text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
                  Live System
                </span>
              </div>
            </div>

            <div className="flex-1 p-3 space-y-1.5 overflow-y-auto">
              <SidebarItem 
                icon={LayoutDashboard} 
                label="Dashboard" 
                active={activeTab === 'overview'} 
                onClick={() => setActiveTab('overview')} 
              />
              <SidebarItem 
                icon={FileText} 
                label="Reports / ሪፖርቶች" 
                active={activeTab === 'reports'} 
                onClick={() => setActiveTab('reports')} 
                badge={notifications.length > 0 ? notifications.length : undefined}
              />
              {profile?.role !== 'receptionist' && (
                <>
                  {profile?.role === 'regional_police' && (
                    <SidebarItem 
                      icon={Users} 
                      label="User Management / ተጠቃሚዎች" 
                      active={activeTab === 'users'} 
                      onClick={() => setActiveTab('users')} 
                    />
                  )}
                  <SidebarItem 
                    icon={Building2} 
                    label="Hotel Directory / ሆቴሎች" 
                    active={activeTab === 'hotels'} 
                    onClick={() => setActiveTab('hotels')} 
                  />
                </>
              )}
              {profile?.role !== 'receptionist' && (
                <SidebarItem 
                  icon={ShieldAlert} 
                  label="Wanted List / ተፈላጊዎች" 
                  active={activeTab === 'wanted'} 
                  onClick={() => setActiveTab('wanted')} 
                />
              )}
              <SidebarItem 
                icon={BookOpen} 
                label="Manual / መመሪያ" 
                active={activeTab === 'manual'} 
                onClick={() => setActiveTab('manual')} 
              />
              <SidebarItem 
                icon={Settings} 
                label="Settings / ሴቲንግ" 
                active={activeTab === 'settings'} 
                onClick={() => setActiveTab('settings')} 
              />

              {/* Official YouTube Channel Sidebar Link */}
              <div className="pt-2">
                <a
                  href="https://www.youtube.com/channel/UCiai-rT4Ei1G0KmSxX8n4UA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-red-950/60 to-red-900/40 hover:from-red-900/80 hover:to-red-800/60 border border-red-500/30 text-red-200 hover:text-white transition-all shadow-md active:scale-[0.98] group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-xl bg-red-600 flex items-center justify-center text-white shadow-sm group-hover:scale-110 transition-transform">
                      <Youtube className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-black leading-tight text-white">YouTube ቻናል</p>
                      <p className="text-[10px] text-red-300 font-bold">Subscribe / ቤተሰብ ይሁኑ</p>
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-red-400 group-hover:translate-x-0.5 transition-transform" />
                </a>
              </div>
            </div>

            <div className="p-4 border-t border-slate-800/80 bg-slate-950/80">
              <div className="flex items-center p-3 bg-slate-900/90 rounded-2xl border border-slate-800 mb-3 shadow-sm">
                <div className="w-10 h-10 bg-amber-500/20 border border-amber-400/30 rounded-xl flex items-center justify-center mr-3 shrink-0">
                  <UserIcon className="w-5 h-5 text-amber-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-white truncate">{profile?.fullName}</p>
                  <p className="text-[10px] text-amber-300/80 uppercase font-bold tracking-wider truncate">{profile?.role?.replace('_', ' ')}</p>
                </div>
              </div>
              <button 
                onClick={() => auth.signOut()}
                className="w-full flex items-center justify-center px-4 py-2.5 text-rose-300 hover:text-white bg-slate-900/70 hover:bg-rose-600/90 rounded-xl transition-all font-bold text-xs border border-slate-800 hover:border-rose-600 shadow-sm active:scale-[0.98]"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout / ውጣ
              </button>
            </div>
          </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-100/60">
        {/* Header */}
        <header className="h-20 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-6 md:px-8 flex items-center justify-between shrink-0 shadow-xs z-20">
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition border border-slate-200/80 shadow-2xs active:scale-[0.98]"
              title="Toggle Menu"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <h2 className="text-lg md:text-xl font-extrabold text-slate-900 capitalize tracking-tight flex items-center">
                {activeTab === 'overview' && 'Dashboard Overview / አጠቃላይ እይታ'}
                {activeTab === 'reports' && 'Guest Reports / የእንግዶች ሪፖርቶች'}
                {activeTab === 'users' && 'User Management / የተጠቃሚዎች መቆጣጠሪያ'}
                {activeTab === 'hotels' && 'Hotel Directory / የአልጋ ቤቶች ማህደር'}
                {activeTab === 'wanted' && 'Wanted Persons / የተፈላጊዎች መዝገብ'}
                {activeTab === 'manual' && 'System Manual / የሲስተሙ መመሪያ'}
                {activeTab === 'settings' && 'System Settings / መቼቶች'}
              </h2>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="relative hidden md:block">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search database..." 
                className="pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 rounded-xl outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 w-64 text-xs font-medium transition-all shadow-2xs"
              />
            </div>
            <button 
              onClick={() => window.print()}
              className="p-2.5 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition shadow-2xs active:scale-[0.98] no-print"
              title="Print Page"
            >
              <Printer className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setActiveTab('reports')}
              className="relative p-2.5 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition shadow-2xs active:scale-[0.98]"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center rounded-full border-2 border-white shadow-sm animate-pulse">
                  {notifications.length}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Content Area */}
        {/* Success Toast */}
        <AnimatePresence>
          {showSuccessToast && (
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] flex items-center px-6 py-4 bg-emerald-600 text-white rounded-2xl shadow-2xl space-x-3"
            >
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center shrink-0">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-sm">እንግዳው በተሳካ ሁኔታ ተመዝግቧል!</p>
                <p className="text-[10px] opacity-80 uppercase font-bold tracking-wider">Guest registered successfully!</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div id="printable-content" className="flex-1 overflow-y-auto p-4 md:p-8 touch-pan-y flex flex-col justify-between bg-slate-100/50">
          <div>
            {/* Benishangul Gumuz Police Commission Header Banner */}
            <div className="mb-6 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 rounded-3xl p-5 md:p-7 text-white shadow-xl border border-amber-500/30 flex flex-col md:flex-row items-center justify-between gap-5 relative overflow-hidden">
              <div className="absolute right-0 top-0 w-96 h-full bg-gradient-to-l from-amber-500/10 to-transparent pointer-events-none" />
              <div className="flex items-center space-x-4 relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border-2 border-amber-400/40 flex items-center justify-center overflow-hidden shrink-0 shadow-lg">
                  {config.logoUrl ? (
                    <img
                      src={config.logoUrl}
                      alt="Official Police Logo"
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Shield className="w-9 h-9 text-amber-400" />
                  )}
                </div>
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-amber-300 tracking-wide">
                    የቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን
                  </h2>
                  <p className="text-xs md:text-sm font-bold text-slate-300 uppercase tracking-widest mt-0.5">
                    Benishangul Gumuz Region Police Commission
                  </p>
                </div>
              </div>

              {/* Motto */}
              <div className="bg-amber-500/15 border border-amber-400/40 rounded-2xl px-5 py-3 text-center shadow-inner relative z-10">
                <span className="text-[10px] text-amber-300 font-extrabold uppercase tracking-widest block mb-0.5">መሪ ቃል / Motto</span>
                <p className="text-sm md:text-base font-extrabold text-white">
                  "በጀግንነት መጠበቅ ፤ በሰብዓዊነት ማገልገል"
                </p>
              </div>
            </div>

            {/* Strict Warning Message */}
            <div className="mb-8 bg-rose-50/80 border-l-4 border-rose-600 p-5 rounded-r-3xl shadow-sm">
              <div className="flex items-start">
                <div className="w-10 h-10 rounded-xl bg-rose-100 border border-rose-200 flex items-center justify-center mr-4 shrink-0 text-rose-700">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-rose-900 font-extrabold text-sm mb-1 uppercase tracking-widest flex items-center">
                    ጥብቅ ማሳሰቢያ / STRICT WARNING
                  </h4>
                  <p className="text-rose-800 text-sm md:text-base leading-relaxed font-bold mb-1.5">
                    በሆቴሉ ወይም አልጋ ቤት ውስጥ አልጋ የያዙ እንግዶችን ሳይመዘግብ የቀረ እና መረጃውን ሞልቶ ለፖሊስ ያልላከ ሪሴፕሽን ተጠያቂ ይሆናል፤ እንግዳው ለሚፈጥረው ለእያንዳንዱ ነገር ኃላፊነቱን የሚወስድ ይሆናል፡፡
                  </p>
                  <p className="text-rose-700 text-xs leading-relaxed font-medium italic opacity-90">
                    Any receptionist who fails to register guests staying in the hotel or guest house and fails to send the information to the police will be held accountable; they will be responsible for everything the guest creates.
                  </p>
                </div>
              </div>
            </div>

            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'users' && renderUserManagement()}
            {activeTab === 'hotels' && renderHotelDirectory()}
            {activeTab === 'wanted' && renderWanted()}
            {activeTab === 'reports' && renderReports()}
            {activeTab === 'manual' && renderManual()}
            {activeTab === 'settings' && renderSettings()}
          </div>

          {/* System Footer */}
          <footer className="mt-12 pt-6 border-t border-slate-200 text-center no-print">
            <p className="text-xs font-bold text-slate-500">
              በቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን ቴክኖሎጂ ማስፋፊያና መረጃ ማዕከል የበለፀገ
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Benishangul Gumuz Region Police Commission Technology & Information Center © {new Date().getFullYear()}
            </p>
          </footer>
        </div>
      </main>

      {/* Report Modal (Receptionist) */}
      <AnimatePresence>
        {showReportModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowReportModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                <h3 className="text-xl font-bold text-slate-800">New Guest Registration / አዲስ እንግዳ መመዝገቢያ</h3>
                <button onClick={() => setShowReportModal(false)} className="p-2 hover:bg-slate-50 rounded-lg">
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleAddReport} className="p-6 space-y-4 overflow-y-auto flex-1 touch-pan-y">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Guest Name / የእንግዳ ስም</label>
                    <input 
                      required
                      placeholder="e.g. Abebe Kebede / ለምሳሌ አበበ ከበደ"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.guestName}
                      onChange={(e) => setFormData({...formData, guestName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Phone / ስልክ</label>
                    <input 
                      required
                      placeholder="e.g. 0911223344 / ለምሳሌ 0911223344"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Origin / የመጣበት ቦታ</label>
                    <input 
                      required
                      placeholder="e.g. Addis Ababa / ለምሳሌ አዲስ አበባ"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.origin}
                      onChange={(e) => setFormData({...formData, origin: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Purpose / የመጣበት ምክንያት</label>
                    <input 
                      required
                      placeholder="e.g. Business / ለምሳሌ ለስራ"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.purpose}
                      onChange={(e) => setFormData({...formData, purpose: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Nationality / ዜግነት</label>
                    <input 
                      required
                      placeholder="e.g. Ethiopian / ለምሳሌ ኢትዮጵያዊ"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.nationality}
                      onChange={(e) => setFormData({...formData, nationality: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Room Number / የአልጋ ቁጥር</label>
                    <input 
                      required
                      placeholder="e.g. 204 / ለምሳሌ 204"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.roomNumber}
                      onChange={(e) => setFormData({...formData, roomNumber: e.target.value})}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">ID Card Photo / የመታወቂያ ፎቶ</label>
                  <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl p-6 bg-slate-50 hover:bg-slate-100 transition-all group relative overflow-hidden">
                    {formData.idCardUrl ? (
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden">
                        <img 
                          src={formData.idCardUrl} 
                          alt="ID Preview" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <button 
                          type="button"
                          onClick={() => setFormData({...formData, idCardUrl: ''})}
                          className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg shadow-lg hover:bg-red-700 transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mx-auto mb-4 group-hover:scale-110 transition-transform">
                          {isUploading ? (
                            <Loader2 className="w-8 h-8 text-amber-600 animate-spin" />
                          ) : (
                            <Camera className="w-8 h-8 text-slate-400" />
                          )}
                        </div>
                        <p className="text-sm font-bold text-slate-700 mb-1">
                          {isUploading ? 'Uploading...' : 'Take Photo or Upload / ፎቶ አንሳ ወይም ጫን'}
                        </p>
                        <p className="text-xs text-slate-400">Supports Camera & Gallery</p>
                        
                        <div className="mt-4 flex space-x-2">
                          <label className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-600 cursor-pointer hover:bg-slate-50 transition flex items-center">
                            <Upload className="w-4 h-4 mr-2" />
                            Gallery
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={handleFileUpload}
                              disabled={isUploading}
                            />
                          </label>
                          <label className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-bold cursor-pointer hover:bg-amber-700 transition flex items-center shadow-lg shadow-amber-100">
                            <Camera className="w-4 h-4 mr-2" />
                            Camera
                            <input 
                              type="file" 
                              accept="image/*" 
                              capture="environment" 
                              className="hidden" 
                              onChange={handleFileUpload}
                              disabled={isUploading}
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="pt-4 flex justify-end space-x-3">
                  <button 
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="px-6 py-2.5 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition"
                  >
                    Cancel / ሰርዝ
                  </button>
                  <button 
                    type="submit"
                    className="px-8 py-2.5 bg-amber-600 text-white font-bold rounded-xl shadow-lg shadow-amber-200 hover:bg-amber-700 transition"
                  >
                    Submit Report / ሪፖርት ላክ
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Wanted Modal (Regional Police) */}
      <AnimatePresence>
        {showWantedModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowWantedModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                <h3 className="text-xl font-bold text-slate-800">
                  {editingWantedId ? 'Edit Wanted Person / ተፈላጊን ቀይር' : 'Add Wanted Person / ተፈላጊ ጨምር'}
                </h3>
                <button onClick={() => setShowWantedModal(false)} className="p-2 hover:bg-slate-50 rounded-lg">
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleAddWanted} className="p-6 space-y-4 overflow-y-auto flex-1 touch-pan-y">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Full Name / ሙሉ ስም</label>
                  <input 
                    required
                    placeholder="e.g. Abebe Kebede / ለምሳሌ አበበ ከበደ"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-red-500"
                    value={wantedFormData.fullName}
                    onChange={(e) => setWantedFormData({...wantedFormData, fullName: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Description / መግለጫ</label>
                  <textarea 
                    required
                    rows={3}
                    placeholder="Describe why this person is wanted... / ይህ ሰው ለምን እንደሚፈለግ ይግለጹ..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-red-500"
                    value={wantedFormData.description}
                    onChange={(e) => setWantedFormData({...wantedFormData, description: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Photo / ፎቶ</label>
                  <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl p-6 bg-slate-50 hover:bg-slate-100 transition-all group relative overflow-hidden">
                    {wantedFormData.photoUrl ? (
                      <div className="relative w-full aspect-square rounded-xl overflow-hidden">
                        <img 
                          src={wantedFormData.photoUrl} 
                          alt="Wanted Preview" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <button 
                          type="button"
                          onClick={() => setWantedFormData({...wantedFormData, photoUrl: ''})}
                          className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg shadow-lg hover:bg-red-700 transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mx-auto mb-4 group-hover:scale-110 transition-transform">
                          {isUploading ? (
                            <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
                          ) : (
                            <Camera className="w-8 h-8 text-slate-400" />
                          )}
                        </div>
                        <p className="text-sm font-bold text-slate-700 mb-1">
                          {isUploading ? 'Uploading...' : 'Upload Photo / ፎቶ ጫን'}
                        </p>
                        
                        <div className="mt-4 flex space-x-2">
                          <label className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-600 cursor-pointer hover:bg-slate-50 transition flex items-center">
                            <Upload className="w-4 h-4 mr-2" />
                            Gallery
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file || !user) return;
                                try {
                                  setIsUploading(true);
                                  
                                  // Compress image
                                  const options = {
                                    maxSizeMB: 0.3,
                                    maxWidthOrHeight: 800,
                                    useWebWorker: true
                                  };
                                  const compressedFile = await imageCompression(file, options);

                                  const reader = new FileReader();
                                  reader.readAsDataURL(compressedFile);
                                  reader.onloadend = () => {
                                    const base64data = reader.result as string;
                                    setWantedFormData(prev => ({ ...prev, photoUrl: base64data }));
                                    setIsUploading(false);
                                  };
                                } catch (err) {
                                  console.error(err);
                                  alert("Upload failed");
                                  setIsUploading(false);
                                }
                              }}
                              disabled={isUploading}
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="pt-4 flex justify-end space-x-3">
                  <button 
                    type="button"
                    onClick={() => setShowWantedModal(false)}
                    className="px-6 py-2.5 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition"
                  >
                    Cancel / ሰርዝ
                  </button>
                  <button 
                    type="submit"
                    className="px-8 py-2.5 bg-red-600 text-white font-bold rounded-xl shadow-lg shadow-red-200 hover:bg-red-700 transition"
                  >
                    {editingWantedId ? 'Update Wanted / አድስ' : 'Post Wanted / ተፈላጊውን ለጥፍ'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Registration Modal */}
      <AnimatePresence>
        {showUserModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowUserModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                <h3 className="text-xl font-bold text-slate-800">Pre-register Police / ፖሊስ አስቀድመህ መዝግብ</h3>
                <button onClick={() => setShowUserModal(false)} className="p-2 hover:bg-slate-50 rounded-lg">
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleRegisterPolice} className="p-6 space-y-4 overflow-y-auto flex-1 touch-pan-y">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Full Name / ሙሉ ስም</label>
                  <input 
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="Officer Full Name"
                    value={userFormData.fullName}
                    onChange={(e) => setUserFormData({...userFormData, fullName: e.target.value})}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Phone / ስልክ</label>
                    <input 
                      required
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      placeholder="09..."
                      value={userFormData.phoneNumber}
                      onChange={(e) => setUserFormData({...userFormData, phoneNumber: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Role / ሚና</label>
                    <select 
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                      value={userFormData.role}
                      onChange={(e) => setUserFormData({...userFormData, role: e.target.value as any})}
                    >
                      <option value="wereda_police">Wereda Police (የወረዳ ፖሊስ)</option>
                      <option value="city_police">City Police (የከተማ ፖሊስ)</option>
                      <option value="zone_police">Zone Police (የዞን ፖሊስ)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">
                    {userFormData.role === 'wereda_police' ? 'Wereda / ወረዳ' : 
                     userFormData.role === 'city_police' ? 'City / ከተማ' : 'Zone / ዞን'}
                  </label>
                  <input 
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                    value={userFormData.role === 'wereda_police' ? userFormData.jurisdiction.wereda : 
                           userFormData.role === 'city_police' ? userFormData.jurisdiction.city : userFormData.jurisdiction.zone}
                    onChange={(e) => {
                      const val = e.target.value;
                      const jur = { ...userFormData.jurisdiction };
                      if (userFormData.role === 'wereda_police') jur.wereda = val;
                      else if (userFormData.role === 'city_police') jur.city = val;
                      else jur.zone = val;
                      setUserFormData({...userFormData, jurisdiction: jur});
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Kebele / ቀበሌ (Optional)</label>
                  <input 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                    value={userFormData.jurisdiction.kebele}
                    onChange={(e) => setUserFormData({
                      ...userFormData, 
                      jurisdiction: { ...userFormData.jurisdiction, kebele: e.target.value }
                    })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Email / ኢሜል</label>
                  <input 
                    type="email"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="officer@example.com"
                    value={userFormData.email}
                    onChange={(e) => setUserFormData({...userFormData, email: e.target.value})}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Password / የይለፍ ቃል</label>
                  <input 
                    type="text"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                    value={userFormData.password}
                    onChange={(e) => setUserFormData({...userFormData, password: e.target.value})}
                  />
                  <p className="text-[10px] text-slate-400 italic">This temporary password will be needed by the officer to complete their registration. / ይህ ጊዜያዊ የይለፍ ቃል ፖሊሱ ምዝገባቸውን ለማጠናቀቅ ያስፈልጋቸዋል፡፡</p>
                </div>

                <div className="pt-4 flex justify-end space-x-3">
                  <button 
                    type="button"
                    onClick={() => setShowUserModal(false)}
                    className="px-6 py-2.5 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition"
                  >
                    Cancel / ሰርዝ
                  </button>
                  <button 
                    type="submit"
                    disabled={isUploading}
                    className="px-8 py-2.5 bg-amber-600 text-white font-bold rounded-xl shadow-lg shadow-amber-200 hover:bg-amber-700 transition flex items-center"
                  >
                    {isUploading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                    Save Officer / አባልን መዝግብ
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Detail Modal */}
      <AnimatePresence>
        {selectedReport && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedReport(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              id="printable-report"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center overflow-hidden shrink-0">
                    {config.logoUrl ? (
                      <img
                        src={config.logoUrl}
                        alt="Police Logo"
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <Shield className="w-6 h-6 text-amber-600" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">የእንግዳ መረጃ ዝርዝር / Guest Details</h3>
                    <p className="text-[11px] text-slate-500 font-medium">ቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን • Report ID: {selectedReport.id}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 no-print">
                  <button 
                    onClick={() => window.print()}
                    className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-amber-600 transition shadow-sm"
                    title="Print / አትም"
                  >
                    <Printer className="w-5 h-5" />
                  </button>
                  <button onClick={() => setSelectedReport(null)} className="p-2 hover:bg-slate-200 rounded-lg transition">
                    <X className="w-6 h-6 text-slate-400" />
                  </button>
                </div>
              </div>
              <div className="p-4 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 overflow-y-auto flex-1 touch-pan-y">
                <div className="space-y-6">
                  <section>
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Identity / ማንነት</h4>
                    <div className="space-y-3">
                      <DetailRow label="Full Name" value={selectedReport.guestName} />
                      <DetailRow label="Phone" value={selectedReport.phoneNumber} />
                      <DetailRow label="Nationality" value={selectedReport.nationality} />
                    </div>
                  </section>
                  <section>
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Visit Info / የጉብኝት መረጃ</h4>
                    <div className="space-y-3">
                      <DetailRow label="Origin" value={selectedReport.origin} />
                      <DetailRow label="Purpose" value={selectedReport.purpose} />
                      <DetailRow label="Room" value={selectedReport.roomNumber} />
                    </div>
                  </section>
                  <section>
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Hotel Info / የሆቴል መረጃ</h4>
                    <div className="space-y-3">
                      <DetailRow label="Hotel" value={selectedReport.hotelName} />
                      <DetailRow 
                        label="Location" 
                        value={`${selectedReport.hotelAddress?.city || selectedReport.hotelAddress?.zone}, ${selectedReport.hotelAddress?.wereda}`} 
                      />
                    </div>
                  </section>
                </div>
                <div className="space-y-6">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">ID Document / መታወቂያ</h4>
                  <div className="aspect-[4/3] bg-slate-100 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden group relative">
                    {selectedReport.idCardUrl ? (
                      <img 
                        src={selectedReport.idCardUrl} 
                        alt="ID Card" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="text-center p-6">
                        <FileText className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                        <p className="text-xs text-slate-400">No ID photo uploaded</p>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                      <button 
                        onClick={() => setEnlargedImage(selectedReport.idCardUrl)}
                        className="px-4 py-2 bg-white text-slate-900 rounded-lg font-bold text-sm shadow-xl flex items-center"
                      >
                        <ZoomIn className="w-4 h-4 mr-2" />
                        View Full Size
                      </button>
                    </div>
                  </div>
                  {selectedReport.isWantedMatch && profile?.role !== 'receptionist' && (
                    <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start">
                      <ShieldAlert className="w-6 h-6 text-red-600 mr-3 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-red-700">Wanted Person Alert!</p>
                        <p className="text-xs text-red-600 mt-1">This guest matches a profile in the regional wanted database.</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Credentials & Password Recovery Modal */}
      <AnimatePresence>
        {selectedHotelCredentials && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setSelectedHotelCredentials(null);
                setEditingPasswordMode(false);
                setNewPasswordInput('');
              }}
              className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col border border-slate-200"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
                    <Key className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {selectedHotelCredentials.role === 'receptionist' ? 'የሆቴል መረጃና የይለፍ ቃል' : 'የፖሊስ አባል መረጃና የይለፍ ቃል'}
                    </h3>
                    <p className="text-xs text-amber-200/80">Account Credentials & Access Recovery</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setSelectedHotelCredentials(null);
                    setEditingPasswordMode(false);
                    setNewPasswordInput('');
                  }} 
                  className="p-2 hover:bg-white/10 rounded-xl text-white/80 hover:text-white transition"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-6 overflow-y-auto flex-1 touch-pan-y custom-scrollbar">
                {/* Admin Notice */}
                <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-4 text-xs text-amber-950 space-y-1">
                  <p className="font-bold flex items-center text-amber-900">
                    <Sparkles className="w-4 h-4 mr-1.5 text-amber-600" />
                    የአድሚን መመሪያ / Admin Notice:
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    ተጠቃሚው የይለፍ ቃል ከረሳ ወይም አዲስ መግቢያ ከፈለገ ይህንን የይለፍ ቃል እና የተመዘገበውን ኢሜል ተጠቅመው እንዲገቡ ያግዟቸው። ወይም ከታች ያለውን <b>"ሙሉ መረጃውን ኮፒ አድርግ"</b> በመጫን በቴሌግራም/SMS ይላኩላቸው።
                  </p>
                </div>

                {/* Profile Information Box */}
                <div className="bg-slate-50 rounded-2xl p-4 space-y-3 border border-slate-200/80">
                  <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200/60">
                    <span className="text-slate-500 font-bold">
                      {selectedHotelCredentials.role === 'receptionist' ? 'የሆቴሉ / ማረፊያው ስም:' : 'የተጠቃሚው ሙሉ ስም:'}
                    </span>
                    <span className="font-bold text-slate-900">
                      {selectedHotelCredentials.hotelName || selectedHotelCredentials.fullName}
                    </span>
                  </div>

                  {selectedHotelCredentials.role === 'receptionist' && selectedHotelCredentials.hotelName && (
                    <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200/60">
                      <span className="text-slate-500 font-bold">የኃላፊው / ሪሴፕሽኑ ስም:</span>
                      <span className="font-bold text-slate-800">{selectedHotelCredentials.fullName}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200/60">
                    <span className="text-slate-500 font-bold">ድርሻ / Role:</span>
                    <span className="font-bold px-2 py-0.5 bg-amber-100 text-amber-900 rounded text-[11px] uppercase">
                      {selectedHotelCredentials.role?.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200/60">
                    <span className="text-slate-500 font-bold">ስልክ ቁጥር:</span>
                    <a href={`tel:${selectedHotelCredentials.phoneNumber}`} className="font-bold text-amber-700 hover:underline">
                      {selectedHotelCredentials.phoneNumber || 'ያልተሞላ'}
                    </a>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-bold">አድራሻ / Location:</span>
                    <span className="font-bold text-slate-700">
                      {selectedHotelCredentials.role === 'receptionist'
                        ? `${selectedHotelCredentials.hotelAddress?.zone || selectedHotelCredentials.hotelAddress?.city || ''}, ${selectedHotelCredentials.hotelAddress?.wereda || ''} ${selectedHotelCredentials.hotelAddress?.kebele ? `(ቀበሌ ${selectedHotelCredentials.hotelAddress.kebele})` : ''}`
                        : `${selectedHotelCredentials.policeJurisdiction?.zone || selectedHotelCredentials.policeJurisdiction?.city || selectedHotelCredentials.jurisdiction?.zone || selectedHotelCredentials.jurisdiction?.city || selectedHotelCredentials.jurisdiction?.wereda || 'Benishangul-Gumuz'}`
                      }
                    </span>
                  </div>
                </div>

                {/* Login Credentials Box */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    የመግቢያ መረጃዎች / Login Access Credentials
                  </h4>
                  
                  {/* Email Box */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                        Username / Email (ኢሜል መለያ)
                      </span>
                      <span className="font-mono text-sm font-bold text-slate-900">{selectedHotelCredentials.email}</span>
                    </div>
                    <button
                      onClick={() => handleCopyEmail(selectedHotelCredentials.email)}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 rounded-xl text-slate-700 border border-slate-200 text-xs font-bold flex items-center shadow-sm transition"
                      title="Copy Email"
                    >
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      ኮፒ
                    </button>
                  </div>

                  {/* Password Box */}
                  <div className="p-4 bg-amber-50/80 border-2 border-amber-400 rounded-2xl flex flex-col space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-amber-900 font-bold block uppercase tracking-wider flex items-center">
                          <Key className="w-3.5 h-3.5 mr-1 text-amber-600" />
                          የተመዘገበው የይለፍ ቃል (Registered Password)
                        </span>
                        <span className="font-mono text-xl font-extrabold text-amber-950 tracking-wider">
                          {selectedHotelCredentials.initialPassword || selectedHotelCredentials.password || '••••••••'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleCopyPassword(selectedHotelCredentials.initialPassword || selectedHotelCredentials.password || '')}
                          className={cn(
                            "px-4 py-2 rounded-xl text-xs font-bold flex items-center shadow-md transition",
                            copiedPassword ? "bg-green-600 text-white" : "bg-amber-600 hover:bg-amber-700 text-white"
                          )}
                        >
                          {copiedPassword ? <Check className="w-4 h-4 mr-1.5" /> : <Copy className="w-4 h-4 mr-1.5" />}
                          {copiedPassword ? "ተገልብጧል!" : "ኮፒ አድርግ"}
                        </button>
                      </div>
                    </div>

                    {/* Quick Password Reset / Edit Section */}
                    {!editingPasswordMode ? (
                      <div className="pt-2 border-t border-amber-200/80 flex justify-end">
                        <button
                          onClick={() => {
                            setEditingPasswordMode(true);
                            setNewPasswordInput(selectedHotelCredentials.password || selectedHotelCredentials.initialPassword || '');
                          }}
                          className="text-xs text-amber-800 hover:text-amber-950 font-bold flex items-center hover:underline"
                        >
                          <Edit2 className="w-3.5 h-3.5 mr-1" />
                          የይለፍ ቃል ቀይር / Reset Password
                        </button>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-amber-300 space-y-2 bg-white/80 p-3 rounded-xl">
                        <label className="text-xs font-bold text-slate-700 block">አዲስ የይለፍ ቃል ያስገቡ (New Password):</label>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="text"
                            value={newPasswordInput}
                            onChange={(e) => setNewPasswordInput(e.target.value)}
                            placeholder="አዲስ የይለፍ ቃል..."
                            className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm font-mono outline-none focus:ring-2 focus:ring-amber-500"
                          />
                          <button
                            onClick={() => handleUpdateUserPassword(selectedHotelCredentials, newPasswordInput)}
                            disabled={isUpdatingPassword}
                            className="px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-bold flex items-center shadow-sm disabled:opacity-50"
                          >
                            {isUpdatingPassword ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <Save className="w-3.5 h-3.5 mr-1" />}
                            አስቀምጥ
                          </button>
                          <button
                            onClick={() => {
                              setEditingPasswordMode(false);
                              setNewPasswordInput('');
                            }}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold"
                          >
                            ሰርዝ
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Big Share CTA Button */}
                <div className="pt-2">
                  <button
                    onClick={() => handleCopyFormattedMessage(selectedHotelCredentials)}
                    className={cn(
                      "w-full py-3.5 px-4 rounded-2xl font-bold text-sm transition flex items-center justify-center shadow-md",
                      copiedMessage 
                        ? "bg-green-600 text-white shadow-green-100" 
                        : "bg-slate-900 hover:bg-slate-800 text-white"
                    )}
                  >
                    {copiedMessage ? <CheckCheck className="w-5 h-5 mr-2" /> : <Send className="w-5 h-5 mr-2 text-amber-400" />}
                    {copiedMessage ? "ሙሉ መልዕክቱ ተገልብጧል! (Ready for SMS/Telegram)" : "መረጃውን ለተጠቃሚው ለመላክ ሙሉ ኮፒ አድርግ (Copy Formatted Message)"}
                  </button>
                  <p className="text-[11px] text-slate-400 text-center mt-1.5">
                    ይህንን ኮፒ በማድረግ በቴሌግራም ወይም በሜሴጅ በቀላሉ መላክ ይችላሉ።
                  </p>
                </div>

                {/* Trade License (if available) */}
                {selectedHotelCredentials.role === 'receptionist' && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">
                      የንግድ ፈቃድ / መመዝገቢያ ሰነድ (Trade License)
                    </h4>
                    {selectedHotelCredentials.tradeLicenseUrl ? (
                      <div className="relative rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 group">
                        <img 
                          src={selectedHotelCredentials.tradeLicenseUrl} 
                          alt="Trade License" 
                          className="w-full h-48 object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center space-x-2">
                          <button
                            onClick={() => setEnlargedImage(selectedHotelCredentials.tradeLicenseUrl)}
                            className="px-4 py-2 bg-white text-slate-900 font-bold text-xs rounded-xl shadow-lg flex items-center"
                          >
                            <ZoomIn className="w-4 h-4 mr-1" />
                            ሙሉ መጠን እይ (Full Preview)
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center text-xs text-slate-400">
                        ምንም የተያያዘ የንግድ ፈቃድ ሰነድ የለም / No document uploaded
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => {
                    setSelectedHotelCredentials(null);
                    setEditingPasswordMode(false);
                    setNewPasswordInput('');
                  }}
                  className="px-6 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition shadow-sm"
                >
                  ዝጋ / Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Image Enlargement Modal */}
      <AnimatePresence>
        {enlargedImage && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-black/95 flex items-center justify-center p-4 md:p-12"
            onClick={() => setEnlargedImage(null)}
          >
            <button 
              className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition"
              onClick={() => setEnlargedImage(null)}
            >
              <X className="w-8 h-8" />
            </button>
            <motion.img 
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              src={enlargedImage} 
              alt="Enlarged ID" 
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const DetailRow = ({ label, value }: any) => (
  <div className="flex justify-between items-center">
    <span className="text-sm text-slate-500">{label}</span>
    <span className="text-sm font-bold text-slate-800">{value}</span>
  </div>
);
