import React, { useState, useEffect, useMemo } from 'react';
import { 
  auth, db 
} from './firebase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  onSnapshot, 
  collection, 
  query, 
  where, 
  orderBy, 
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  getDocFromServer
} from 'firebase/firestore';
import { 
  LayoutDashboard, 
  Video, 
  Wallet, 
  Users, 
  MessageSquare, 
  Settings, 
  LogOut, 
  Plus, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle,
  ChevronRight,
  Menu,
  X,
  TrendingUp,
  DollarSign,
  ShieldCheck,
  Download,
  ExternalLink,
  Copy,
  Share2,
  Facebook,
  Play,
  Bell,
  Send,
  Gift,
  Youtube,
  Package,
  FileCheck,
  Rocket,
  Zap,
  Globe,
  Lightbulb,
  Handshake,
  Headphones,
  HelpCircle,
  Info,
  Mail,
  ArrowRight,
  Sparkles,
  Activity,
  Search,
  Trash2,
  UserPlus,
  ChevronLeft,
  LogIn,
  Film,
  PlaySquare,
  Palette,
  Image,
  Camera,
  PenTool
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// --- Types ---
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

interface UserProfile {
  uid: string;
  username: string;
  email: string;
  coins: number;
  referralCode: string;
  referredBy?: string;
  invitedCount: number;
  role: 'user' | 'admin';
  hasUsedWelcomeOffer: boolean;
  createdAt: any;
}

interface Order {
  id: string;
  userId: string;
  userEmail?: string;
  type: 'movie' | 'series';
  name: string;
  episode?: string;
  duration: number;
  cost: number;
  status: 'pending' | 'in-progress' | 'completed';
  downloadUrl?: string;
  createdAt: any;
  language?: string;
  customLanguage?: string;
  dialect?: string;
  adminNotes?: string;
}

type ShowModalParams = {
  type: 'confirm' | 'info' | 'error' | 'success';
  title: string;
  message: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
};

type ShowModalFn = (params: ShowModalParams) => void;

interface TopUp {
  id: string;
  userId: string;
  amount: number;
  coins: number;
  screenshotUrl: string;
  paymentMethod?: 'cash' | 'binance';
  senderNumber?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
}

interface Complaint {
  id: string;
  userId: string;
  message: string;
  reply?: string;
  status: 'open' | 'closed';
  createdAt: any;
}

interface ShareTask {
  id: string;
  userId: string;
  userEmail: string;
  screenshotUrls: string[];
  status: 'pending' | 'approved' | 'rejected';
  rewardCoins: number;
  createdAt: any;
  adminNotes?: string;
}

// --- Constants ---
const COIN_VALUE = 20; // 20 coins = 1 USD

const calculateOrderCost = (minutes: number, hasUsedWelcomeOffer: boolean) => {
  // One-time offer: 5 minutes for $1 (20 coins)
  if (!hasUsedWelcomeOffer && minutes === 5) {
    return 20;
  }

  // Standard Pricing: $1 base + $1 per 5 minutes
  // In coins: 20 base + 20 * (minutes / 5)
  // Which simplifies to: 20 + 4 * minutes
  const baseCostInCoins = 20;
  const minuteCostInCoins = (minutes / 5) * 20;
  return baseCostInCoins + minuteCostInCoins;
};

// --- Error Handler ---
function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Components ---

const StarField = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-[#050508]">
      {/* 🌌 Sleek 2D Gradient Background */}
      <div 
        className="absolute inset-0 opacity-40 blur-[100px]"
        style={{
          background: `
            radial-gradient(circle at 10% 10%, var(--color-accent-red) 0%, transparent 40%),
            radial-gradient(circle at 90% 90%, var(--color-accent-purple) 0%, transparent 40%)
          `
        }}
      />
      
      {/* 🌑 Subtle Vignette */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-bg-primary/20 to-bg-primary" />

      {/* ✨ Static Minimal Stars (Low Performance Cost) */}
      {[...Array(50)].map((_, i) => (
        <div
          key={i}
          className="absolute bg-white/20 rounded-full"
          style={{
            width: Math.random() * 2 + 1 + 'px',
            height: Math.random() * 2 + 1 + 'px',
            left: Math.random() * 100 + '%',
            top: Math.random() * 100 + '%',
          }}
        />
      ))}
    </div>
  );
};

const Button = ({ 
  children, 
  className, 
  variant = 'primary', 
  size = 'md',
  glow = false,
  ...props 
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'gold',
  size?: 'sm' | 'md' | 'lg' | 'xl',
  glow?: boolean
}) => {
  const variants = {
    primary: 'bg-accent-red hover:bg-red-500 text-white shadow-[0_8px_25px_-5px_rgba(255,62,62,0.4)]',
    secondary: 'bg-white/10 hover:bg-white/15 text-white backdrop-blur-md border border-white/5',
    outline: 'border-2 border-white/10 hover:border-white/20 text-slate-300 hover:text-white backdrop-blur-sm',
    ghost: 'hover:bg-white/5 text-slate-400 hover:text-slate-100',
    danger: 'bg-red-600/20 hover:bg-red-600 text-red-500 hover:text-white border border-red-500/20',
    gold: 'bg-accent-gold hover:brightness-110 text-black font-black shadow-[0_8px_25px_-5px_rgba(255,204,51,0.3)]'
  };

  const sizes = {
    sm: 'px-4 py-2 text-xs font-bold uppercase tracking-wider',
    md: 'px-6 py-3 text-sm font-bold',
    lg: 'px-8 py-4 text-base font-black uppercase tracking-tight',
    xl: 'px-14 py-6 text-2xl font-black uppercase tracking-tighter'
  };

  return (
    <motion.button 
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        'inline-flex items-center justify-center rounded-2xl transition-all duration-300 active:scale-95 disabled:opacity-50 disabled:pointer-events-none gap-3 active:scale-[0.98]',
        variants[variant],
        sizes[size],
        glow && 'animate-pulse-glow',
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
};

const TypewriterEffect = ({ words }: { words: string[] }) => {
  const [index, setIndex] = useState(0);
  const [subIndex, setSubIndex] = useState(0);
  const [reverse, setReverse] = useState(false);

  useEffect(() => {
    if (subIndex === words[index].length + 1 && !reverse) {
      setTimeout(() => setReverse(true), 2000);
      return;
    }

    if (subIndex === 0 && reverse) {
      setReverse(false);
      setIndex((prev) => (prev + 1) % words.length);
      return;
    }

    const timeout = setTimeout(() => {
      setSubIndex((prev) => prev + (reverse ? -1 : 1));
    }, Math.max(reverse ? 75 : subIndex === words[index].length ? 1000 : 150, parseInt((Math.random() * 150).toString())));

    return () => clearTimeout(timeout);
  }, [subIndex, index, reverse, words]);

  return (
    <p className="text-xl md:text-2xl text-slate-400 leading-relaxed">
      {`${words[index].substring(0, subIndex)}${subIndex <= words[index].length ? '|' : ''}`}
    </p>
  );
};

const Card = ({ children, className, accent, ...props }: { children: React.ReactNode; className?: string; accent?: string } & React.HTMLAttributes<HTMLDivElement>) => (
  <div 
    className={cn(
      "glass-card p-8 rounded-[2.5rem] relative overflow-hidden group transition-all duration-500",
      accent === 'accent-red' && 'hover:shadow-[0_20px_60px_-15px_rgba(255,62,62,0.15)] border-accent-red/20',
      accent === 'accent-gold' && 'hover:shadow-[0_20px_60px_-15px_rgba(255,204,51,0.15)] border-accent-gold/20',
      className
    )}
    {...props}
  >
    {children}
  </div>
);

const Badge = ({ children, variant = 'primary', className }: { children: React.ReactNode; variant?: 'primary' | 'success' | 'warning' | 'danger' | 'gold' | 'secondary' | 'default' | 'error', className?: string }) => {
  const styles = {
    primary: 'bg-white/5 text-slate-300 border-white/10',
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    danger: 'bg-red-500/10 text-red-400 border-red-500/20',
    gold: 'bg-accent-gold/10 text-accent-gold border-accent-gold/20',
    secondary: 'bg-white/5 text-slate-400 border-white/10',
    default: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
    error: 'bg-red-500/10 text-red-400 border-red-500/20'
  };
  return (
    <span className={cn("px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border shrink-0", styles[variant], className)}>
      {children}
    </span>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState<{ id: string, type: 'success' | 'error' | 'info', message: string }[]>([]);
  
  // Custom Modal State
  const [modal, setModal] = useState<{
    isOpen: boolean;
    type: 'confirm' | 'info' | 'error' | 'success';
    title: string;
    message: string;
    onConfirm?: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
  }>({
    isOpen: false,
    type: 'info',
    title: '',
    message: '',
  });

  const showModal = (params: {
    type: 'confirm' | 'info' | 'error' | 'success';
    title: string;
    message: string;
    onConfirm?: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
  }) => {
    setModal({ ...params, isOpen: true });
  };

  const closeModal = () => {
    setModal(prev => ({ ...prev, isOpen: false }));
  };

  const addNotification = (type: 'success' | 'error' | 'info', message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setNotifications(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  // Data States
  const [orders, setOrders] = useState<Order[]>([]);
  const [topups, setTopups] = useState<TopUp[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [shareTasks, setShareTasks] = useState<ShareTask[]>([]);
  
  // Admin States
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [allTopups, setAllTopups] = useState<TopUp[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [allReferrals, setAllReferrals] = useState<any[]>([]);
  const [allShareTasks, setAllShareTasks] = useState<ShareTask[]>([]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        // Test connection
        try {
          await getDocFromServer(doc(db, 'test', 'connection'));
        } catch (error) {
          if (error instanceof Error && error.message.includes('the client is offline')) {
            console.error("Please check your Firebase configuration.");
          }
        }

        // Fetch or Create Profile
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          const data = userDoc.data() as UserProfile;
          setProfile(data);
          if (data.role === 'admin') setActiveTab('admin-dashboard');
        } else {
          // Check for referral in URL
          const urlParams = new URLSearchParams(window.location.search);
          const refCode = urlParams.get('ref');
          
          let referredBy = '';
          if (refCode) {
            // Find user with this referral code
            // This is a bit complex for a client-side only check without a cloud function,
            // but we'll handle it during admin approval or similar if needed.
            // For now, we'll just store the code.
            referredBy = refCode;
            // Create a referral claim for admin to approve
            await addDoc(collection(db, 'referrals'), {
              newUserUid: firebaseUser.uid,
              newUserName: firebaseUser.displayName || 'New User',
              referralCode: refCode,
              status: 'pending',
              createdAt: serverTimestamp()
            });
          }

          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            username: firebaseUser.displayName || 'User-' + Math.random().toString(36).substring(2, 7).toUpperCase(),
            email: firebaseUser.email || '',
            coins: 0,
            referralCode: 'REF-' + Math.random().toString(36).substring(2, 7).toUpperCase(),
            referredBy: referredBy,
            invitedCount: 0,
            role: firebaseUser.email === 'mehv237@gmail.com' ? 'admin' : 'user',
            hasUsedWelcomeOffer: false,
            createdAt: serverTimestamp()
          };
          await setDoc(userDocRef, newProfile);
          setProfile(newProfile);
          if (newProfile.role === 'admin') setActiveTab('admin-dashboard');
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Real-time Data Listeners
  useEffect(() => {
    if (!user || !profile) return;

    const qOrders = query(collection(db, 'orders'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubOrders = onSnapshot(qOrders, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'orders'));

    const qTopups = query(collection(db, 'topups'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubTopups = onSnapshot(qTopups, (snapshot) => {
      setTopups(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TopUp)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'topups'));

    const qComplaints = query(collection(db, 'complaints'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubComplaints = onSnapshot(qComplaints, (snapshot) => {
      setComplaints(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Complaint)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'complaints'));

    const qShareTasks = query(collection(db, 'shareTasks'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubShareTasks = onSnapshot(qShareTasks, (snapshot) => {
      setShareTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShareTask)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'shareTasks'));

    // Admin Listeners
    let unsubAllOrders: () => void = () => {};
    let unsubAllTopups: () => void = () => {};
    let unsubAllUsers: () => void = () => {};

    if (profile.role === 'admin') {
      const qAllOrders = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      unsubAllOrders = onSnapshot(qAllOrders, (snapshot) => {
        setAllOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'orders'));

      const qAllTopups = query(collection(db, 'topups'), orderBy('createdAt', 'desc'));
      unsubAllTopups = onSnapshot(qAllTopups, (snapshot) => {
        setAllTopups(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TopUp)));
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'topups'));

      const qAllUsers = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
      unsubAllUsers = onSnapshot(qAllUsers, (snapshot) => {
        setAllUsers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'users'));

      const qAllComplaints = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'));
      const unsubAllComplaints = onSnapshot(qAllComplaints, (snapshot) => {
        setAllComplaints(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Complaint)));
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'complaints'));

      const qAllReferrals = query(collection(db, 'referrals'), orderBy('createdAt', 'desc'));
      const unsubAllReferrals = onSnapshot(qAllReferrals, (snapshot) => {
        setAllReferrals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'referrals'));

      const qAllShareTasks = query(collection(db, 'shareTasks'), orderBy('createdAt', 'desc'));
      const unsubAllShareTasks = onSnapshot(qAllShareTasks, (snapshot) => {
        setAllShareTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShareTask)));
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'shareTasks'));

      return () => {
        unsubOrders();
        unsubTopups();
        unsubComplaints();
        unsubShareTasks();
        unsubAllOrders();
        unsubAllTopups();
        unsubAllUsers();
        unsubAllComplaints();
        unsubAllReferrals();
        unsubAllShareTasks();
      };
    }
  }, [user, profile]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      addNotification('success', `أهلاً بك مرة أخرى، ${result.user.displayName || 'صديقنا العبقري'} ✨`);
    } catch (error: any) {
      if (error.code === 'auth/unauthorized-domain') {
        showModal({
          type: 'error',
          title: 'خطأ في النطاق',
          message: 'هذا النطاق غير مصرح به في إعدادات Firebase.'
        });
      } else if (error.code === 'auth/popup-closed-by-user') {
        // Silently handle
      } else {
        showModal({
          type: 'error',
          title: 'فشل الدخول',
          message: `فشل تسجيل الدخول: ${error.message}`
        });
      }
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center dynamic-bg">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return <LandingView onGoogleLogin={handleLogin} addNotification={addNotification} showModal={showModal} />;
  }



  if (profile?.role === 'admin' && activeTab.startsWith('admin')) {
    const adminStatsData = {
      users: allUsers.length,
      orders: allOrders.length,
      pendingTopups: allTopups.filter(t => t.status === 'pending').length,
      pendingComplaints: allComplaints.filter(c => c.status === 'open').length,
      pendingShareTasks: allShareTasks.filter(t => t.status === 'pending').length,
      activeEmails: allUsers.filter(u => u.email).length,
      totalRevenue: allTopups.filter(t => t.status === 'approved').reduce((acc, t) => acc + (t.amount || 0), 0),
      completedOrders: allOrders.filter(o => o.status === 'completed').length,
    };

    return (
      <AdminLayout 
        profile={profile} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        handleLogout={handleLogout}
        stats={adminStatsData}
      >
        {activeTab === 'admin-dashboard' && <AdminDashboardView stats={adminStatsData} users={allUsers} orders={allOrders} setActiveTab={setActiveTab} />}
        {activeTab === 'admin-orders' && <AdminOrdersView orders={allOrders} users={allUsers} showModal={showModal} />}
        {activeTab === 'admin-topups' && <AdminTopUpsView topups={allTopups} users={allUsers} showModal={showModal} />}
        {activeTab === 'admin-users' && <AdminUsersView users={allUsers} showModal={showModal} />}
        {activeTab === 'admin-complaints' && <AdminComplaintsView complaints={allComplaints} users={allUsers} showModal={showModal} />}
        {activeTab === 'admin-referrals' && <AdminReferralsView referrals={allReferrals} users={allUsers} showModal={showModal} />}
        {activeTab === 'admin-share-tasks' && <AdminShareTasksView shareTasks={allShareTasks} users={allUsers} showModal={showModal} />}
      </AdminLayout>
    );
  }

  const SidebarItem = ({ id, icon: Icon, label, isAdmin = false, description, onClick }: { id: string, icon: any, label: string, isAdmin?: boolean, description?: string, onClick?: () => void }) => (
    <div className="px-3">
      <button
        onClick={() => {
          if (onClick) {
            onClick();
          } else {
            setActiveTab(id);
            setIsSidebarOpen(false);
          }
        }}
        className={cn(
          "w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl transition-all duration-300 relative group overflow-hidden",
          activeTab === id 
            ? "bg-accent-red text-white shadow-red-glow" 
            : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
        )}
      >
        <Icon className={cn("w-5 h-5 transition-transform duration-300 group-hover:scale-110", activeTab === id ? "text-white" : "text-slate-500")} strokeWidth={activeTab === id ? 3 : 2} />
        <span className={cn("font-bold text-[13px] tracking-tight relative z-10", activeTab === id ? "font-black" : "font-semibold")}>{label}</span>
        {isAdmin && <ShieldCheck className="w-3.5 h-3.5 ml-auto text-accent-red/60" />}
      </button>
    </div>
  );

  return (
    <div className="flex h-screen bg-bg-primary overflow-hidden w-full max-w-full" dir="rtl">
      {/* Custom Modal System */}
      <AnimatePresence>
        {modal.isOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-bg-sidebar border border-white/10 rounded-[2.5rem] shadow-premium overflow-hidden z-10"
            >
              <div className="p-8 md:p-12 text-center space-y-6">
                <div className={cn(
                  "w-20 h-20 rounded-3xl flex items-center justify-center mx-auto shadow-lg",
                  modal.type === 'error' ? "bg-red-500/10 text-red-500" :
                  modal.type === 'success' ? "bg-emerald-500/10 text-emerald-500" :
                  modal.type === 'confirm' ? "bg-amber-500/10 text-amber-500" : "bg-blue-500/10 text-blue-500"
                )}>
                  {modal.type === 'error' && <AlertCircle className="w-10 h-10" />}
                  {modal.type === 'success' && <CheckCircle2 className="w-10 h-10" />}
                  {modal.type === 'confirm' && <HelpCircle className="w-10 h-10" />}
                  {modal.type === 'info' && <Info className="w-10 h-10" />}
                </div>

                <div className="space-y-3">
                  <h3 className="text-2xl md:text-3xl font-display font-black tracking-tight text-white">{modal.title}</h3>
                  <p className="text-slate-400 font-medium leading-relaxed">{modal.message}</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  {modal.type === 'confirm' ? (
                    <>
                      <Button 
                        variant="ghost" 
                        className="flex-1 h-14 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-black"
                        onClick={() => {
                          if (modal.onCancel) modal.onCancel();
                          closeModal();
                        }}
                      >
                        {modal.cancelText || 'إلغاء'}
                      </Button>
                      <Button 
                        variant="primary" 
                        glow
                        className="flex-1 h-14 rounded-2xl font-black shadow-red-glow"
                        onClick={() => {
                          if (modal.onConfirm) modal.onConfirm();
                          closeModal();
                        }}
                      >
                        {modal.confirmText || 'تأكيد'}
                      </Button>
                    </>
                  ) : (
                    <Button 
                      variant="primary" 
                      glow
                      className="w-full h-14 rounded-2xl font-black shadow-red-glow"
                      onClick={closeModal}
                    >
                      فهمت ذلك
                    </Button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notification System */}
      <div className="notification-container">
        <AnimatePresence>
          {notifications.map(n => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={cn(
                "notification",
                n.type === 'error' ? "border-red-500/20" : "border-emerald-500/20"
              )}
            >
              <div className={cn(
                "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0",
                n.type === 'error' ? "bg-red-500/10 text-red-500" : "bg-emerald-500/10 text-emerald-500"
              )}>
                {n.type === 'error' ? <AlertCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
              </div>
              <p className="text-[13px] font-bold leading-relaxed flex-1 text-right">{n.message}</p>
              <button onClick={() => setNotifications(prev => prev.filter(notif => notif.id !== n.id))}>
                <X className="w-4 h-4 text-slate-600 hover:text-white transition-colors" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[80] lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar (Consistent RTL) */}
      <aside className={cn(
        "fixed inset-y-0 right-0 w-[300px] bg-bg-sidebar border-l border-white/5 z-[90] transition-transform duration-500 lg:translate-x-0 lg:static flex flex-col shadow-3xl",
        isSidebarOpen ? "translate-x-0" : "translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          {/* Logo Area */}
          <div className="p-10 mb-6">
            <div className="flex items-center gap-5">
              <div className="w-14 h-14 premium-gradient-red rounded-2xl flex items-center justify-center shadow-red-glow rotate-[5deg] hover:rotate-0 transition-transform duration-500">
                <Video className="w-7 h-7 text-white" strokeWidth={3} />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-display font-black tracking-tighter text-white">ملخصات <span className="text-accent-red">PRO</span></span>
                <Badge variant="danger" className="py-0 px-2 text-[8px] mt-1 w-fit">GLOBAL EDITION</Badge>
              </div>
            </div>
          </div>

          {/* User Mini Card */}
          <div className="px-6 mb-10">
            <div className="p-4 rounded-[2rem] glass-card border-white/5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl premium-gradient-red flex items-center justify-center text-white font-black text-xl shadow-lg">
                {profile?.username[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-white truncate">{profile?.username}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">متصل الآن</p>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto px-2 scrollbar-hide pb-10 space-y-10">
            <div>
              <p className="px-8 text-[11px] font-black text-slate-600 uppercase tracking-[0.25em] mb-6">قائمة التحكم</p>
              <div className="space-y-1.5">
                <SidebarItem id="dashboard" icon={LayoutDashboard} label="لوحة التحكم" />
                <SidebarItem id="profile" icon={Users} label="حسابي الخاص" />
                <SidebarItem 
                  id="orders" 
                  icon={Video} 
                  label="طلباتي المنفذة" 
                  onClick={() => {
                    const hasCompleted = orders.some(o => o.status === 'completed');
                    setActiveTab('orders');
                    setIsSidebarOpen(false);
                    
                    if (hasCompleted) {
                      // Small delay to let the tab transition
                      setTimeout(() => {
                        showModal({
                          type: 'confirm',
                          title: 'لديك طلبات مكتملة!',
                          message: 'هل تود طلب ملخص جديد الآن لإضافته لمجموعتك؟',
                          onConfirm: () => {
                            window.dispatchEvent(new CustomEvent('open-order-drawer'));
                          },
                          confirmText: 'نعم، اطلب الآن',
                          cancelText: 'ليس الآن'
                        });
                      }, 500);
                    }
                  }}
                />
                <SidebarItem id="wallet" icon={Wallet} label="إدارة المحفظة" />
              </div>
            </div>

            <div>
              <p className="px-8 text-[11px] font-black text-slate-600 uppercase tracking-[0.25em] mb-6">الأرباح والنمو</p>
              <div className="space-y-1.5">
                <SidebarItem id="referrals" icon={Handshake} label="نظام التسويق" />
                <SidebarItem id="gift" icon={Gift} label="هدية التسجيل" />
                <SidebarItem id="portfolio" icon={Play} label="سجل الأعمال" />
              </div>
            </div>

            <div>
              <p className="px-8 text-[11px] font-black text-slate-600 uppercase tracking-[0.25em] mb-6">أدوات اليوتيوب</p>
              <div className="space-y-1.5">
                <SidebarItem id="profit-boost" icon={Zap} label="النمو العالمي 🔥" />
                <SidebarItem id="profit-boost-arabic" icon={Globe} label="النمو العربي ✨" />
                <SidebarItem id="design" icon={Palette} label="تصميمات احترافية 🎨" />
                <SidebarItem id="challenge" icon={Rocket} label="تحدي الـ 30 يوم" />
                <SidebarItem id="security-process" icon={ShieldCheck} label="الأمان والعمليات 🛡️" />
              </div>
            </div>

            <div>
              <p className="px-8 text-[11px] font-black text-slate-600 uppercase tracking-[0.25em] mb-6">المساعدة والدعم</p>
              <div className="space-y-1.5">
                <SidebarItem id="support" icon={Headphones} label="الدعم الفني 🎧" />
              </div>
            </div>

            {profile?.role === 'admin' && (
              <div>
                <p className="px-8 text-[11px] font-black text-accent-red/60 uppercase tracking-[0.25em] mb-6">لوحة الإشراف</p>
                <div className="space-y-1.5">
                  <SidebarItem id="admin-dashboard" icon={ShieldCheck} label="مركز الإدارة" isAdmin />
                  <SidebarItem id="admin-orders" icon={Video} label="إدارة الطلبات" isAdmin />
                  <SidebarItem id="admin-topups" icon={Wallet} label="مدفوعات الشحن" isAdmin />
                  <SidebarItem id="admin-users" icon={Users} label="قاعدة الأعضاء" isAdmin />
                </div>
              </div>
            )}
          </div>

          {/* Footer Sidebar */}
          <div className="p-6 border-t border-white/5 space-y-4">
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-4 px-6 py-4 rounded-2xl bg-white/[0.03] hover:bg-red-500/10 text-slate-500 hover:text-red-500 transition-all duration-300 font-black text-xs uppercase tracking-[0.2em]"
            >
              <LogOut className="w-5 h-5" />
              تسجيل الخروج
            </button>
            <p className="text-[9px] text-center text-slate-700 font-bold uppercase tracking-widest">ملخصات PRO v2.4.0</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen relative bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white/[0.02] via-bg-primary to-bg-primary overflow-x-hidden">
        {/* Sticky Header */}
        <header className="h-20 lg:h-24 flex items-center justify-between px-6 lg:px-12 border-b border-white/5 bg-bg-primary/80 backdrop-blur-3xl sticky top-0 z-40 w-full">
          <div className="flex items-center gap-4 lg:gap-8">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-3 bg-white/5 rounded-2xl lg:hidden text-white hover:bg-white/10 transition-all"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="hidden sm:block">
              <div className="hidden lg:flex items-center gap-3 text-[10px] font-black text-slate-600 uppercase tracking-[0.3em] mb-1.5">
                <span className="hover:text-white transition-colors cursor-pointer" onClick={() => setActiveTab('dashboard')}>المركز</span>
                <ChevronLeft className="w-3 h-3" />
                <span className="text-accent-red">الإحصائيات</span>
              </div>
              <h1 className="text-xl lg:text-3xl font-display font-black tracking-tighter truncate max-w-[150px] sm:max-w-none">أهلاً بك، {profile?.username} 👋</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-8">
            <Button 
              size="md" 
              variant="primary"
              glow
              className="hidden lg:flex shadow-red-glow"
              onClick={() => setActiveTab('orders')}
            >
              <Plus className="w-4 h-4 ml-2" /> اطلب الآن
            </Button>

            <div className="flex items-center gap-2 lg:gap-4 px-4 lg:px-6 py-2 lg:py-3 bg-accent-red/10 border border-accent-red/20 rounded-xl lg:rounded-[1.5rem] shadow-red-glow cursor-pointer group whitespace-nowrap" onClick={() => setActiveTab('wallet')}>
              <div className="w-1.5 h-1.5 lg:w-2.5 lg:h-2.5 rounded-full bg-accent-red animate-pulse" />
              <span className="text-xs lg:text-sm font-black text-white">{profile?.coins} عملة</span>
            </div>
            
            <button className="p-2.5 lg:p-3.5 rounded-xl lg:rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-red-500 hover:bg-white/10 transition-all relative">
              <div className="absolute top-2.5 right-2.5 lg:top-3.5 lg:right-3.5 w-1.5 lg:w-2 bg-accent-red rounded-full" />
              <Bell className="w-5 h-5 lg:w-6 h-6" />
            </button>

            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl glass-3d flex items-center justify-center text-white font-black text-lg lg:text-xl shadow-premium cursor-pointer hover:scale-110 transition-transform shrink-0">
              {profile?.username[0].toUpperCase()}
            </div>
          </div>
        </header>

        {/* Dynamic Content Area */}
        <div className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 lg:py-12 space-y-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'dashboard' && <DashboardView profile={profile} orders={orders} setActiveTab={setActiveTab} showModal={showModal} />}
              {activeTab === 'profile' && <ProfileView profile={profile} />}
              {activeTab === 'orders' && <OrdersView orders={orders} setActiveTab={setActiveTab} profile={profile} showModal={showModal} />}
              {activeTab === 'wallet' && <WalletView profile={profile} topups={topups} showModal={showModal} />}
              {activeTab === 'referrals' && <ReferralsView profile={profile} showModal={showModal} />}
              {activeTab === 'gift' && <GiftView profile={profile} setActiveTab={setActiveTab} />}
              {activeTab === 'support' && <SupportView complaints={complaints} user={user} showModal={showModal} />}
              {activeTab === 'profit-boost' && <ProfitMultiplicationView />}
              {activeTab === 'profit-boost-arabic' && <ArabicProfitBoostView />}
              {activeTab === 'design' && <DesignView />}
              {activeTab === 'challenge' && <Challenge30DaysView />}
              {activeTab === 'packages' && <MonthlyPackagesView />}
              {activeTab === 'policies' && <YouTubePoliciesView />}
              {activeTab === 'security-process' && <SecurityProcessView />}
              
              {/* Admin Views - Handled via dedicated layout branch above */}
              {activeTab === 'admin-orders' && <AdminOrdersView orders={allOrders} users={allUsers} showModal={showModal} />}
              {activeTab === 'admin-topups' && <AdminTopUpsView topups={allTopups} users={allUsers} showModal={showModal} />}
              {activeTab === 'admin-referrals' && <AdminReferralsView referrals={allReferrals} users={allUsers} showModal={showModal} />}
              {activeTab === 'admin-complaints' && <AdminComplaintsView complaints={allComplaints} users={allUsers} showModal={showModal} />}
              {activeTab === 'admin-users' && <AdminUsersView users={allUsers} showModal={showModal} />}
            </motion.div>
          </AnimatePresence>

          {/* Pre-loaded Portfolio View (Hidden when not active) */}
          <div className={cn(activeTab === 'portfolio' ? 'block' : 'hidden')}>
            <PortfolioView />
          </div>
        </div>
      </main>
    </div>
  );
}

// --- Auth & Landing Views ---

function LandingView({ onGoogleLogin, addNotification, showModal }: { onGoogleLogin: () => void, addNotification: (t: 'success' | 'error' | 'info', m: string) => void, showModal: ShowModalFn }) {
  const [authMode, setAuthMode] = useState<'landing' | 'login' | 'signup'>('landing');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (authMode === 'signup') {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: username });
        addNotification('success', 'تم إنشاء الحساب بنجاح! أهلاً بك في ملخصات PRO ✨');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        addNotification('success', 'تم تسجيل الدخول بنجاح! 🚀');
      }
    } catch (error: any) {
      console.error('Auth Error:', error.code, error.message);
      let errorMessage = 'حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.';
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'هذا البريد الإلكتروني مسجل بالفعل. هل حاولت تسجيل الدخول بدلاً من إنشاء حساب جديد؟';
          break;
        case 'auth/invalid-email':
          errorMessage = 'البريد الإلكتروني المدخل غير صحيح.';
          break;
        case 'auth/weak-password':
          errorMessage = 'كلمة المرور ضعيفة جداً، يرجى اختيار كلمة مرور أقوى.';
          break;
        case 'auth/user-not-found':
          errorMessage = 'لا يوجد حساب بهذا البريد، يرجى إنشاء حساب جديد.';
          break;
        case 'auth/wrong-password':
          errorMessage = 'كلمة المرور غير صحيحة.';
          break;
        case 'auth/invalid-credential':
          errorMessage = 'البيانات المدخلة غير صحيحة، تأكد من الإيميل وكلمة المرور.';
          break;
      }
      showModal({
        type: 'error',
        title: 'فشل العملية',
        message: errorMessage
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authMode !== 'landing') {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute inset-0 z-0">
          <StarField />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(800px,100%)] h-[min(800px,100%)] bg-red-600/5 rounded-full blur-[150px]" />
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-lg relative z-10 mx-auto"
        >
          <Card className="p-8 md:p-12 bg-bg-sidebar/90 backdrop-blur-3xl shadow-3xl border-white/10 rounded-[3rem]">
            <div className="text-center space-y-6 mb-12">
              <div className="w-20 h-20 premium-gradient-red rounded-3xl flex items-center justify-center mx-auto shadow-red-glow animate-float">
                <Video className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-4xl font-display font-black tracking-tight">
                {authMode === 'login' ? 'مرحباً بعودتك! 👋' : 'انضم لعائلتنا ✨'}
              </h2>
              <p className="text-slate-500 font-medium">ابدأ الآن رحلتك في عالم صناعة المحتوى الاحترافي.</p>
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-6">
              {authMode === 'signup' && (
                <div className="space-y-2 text-right">
                  <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest px-4">اسم المستخدم العبقري</label>
                  <div className="relative">
                    <Users className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-700" />
                    <input 
                      type="text" 
                      required
                      placeholder="كيف نناديك؟" 
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-14 py-5 focus:outline-none focus:border-red-500/50 transition-all text-white font-bold"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2 text-right">
                <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest px-4">بريدك الإلكتروني (الجيميل)</label>
                <div className="relative">
                  <Mail className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-700" />
                  <input 
                    type="email" 
                    required
                    placeholder="example@gmail.com" 
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-14 py-5 focus:outline-none focus:border-red-500/50 transition-all text-white font-bold"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2 text-right">
                <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest px-4">كلمة المرور المشفرة</label>
                <div className="relative">
                  <ShieldCheck className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-700" />
                  <input 
                    type="password" 
                    required
                    placeholder="••••••••" 
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-14 py-5 focus:outline-none focus:border-red-500/50 transition-all text-white font-bold"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                disabled={isSubmitting}
                variant="primary" 
                glow 
                className="w-full h-20 text-xl font-black rounded-2xl shadow-red-glow mt-4"
              >
                {isSubmitting ? 'جاري التحقق...' : (authMode === 'login' ? 'دخول للمنصة 🚀' : 'إنشاء الحساب الآن ✨')}
              </Button>
            </form>

            <div className="relative my-10">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5" /></div>
              <div className="relative flex justify-center"><span className="bg-bg-sidebar px-4 text-[10px] font-black text-slate-700 uppercase tracking-[0.3em]">أو تابع عبر الموثقين</span></div>
            </div>

            <Button 
              variant="ghost" 
              className="w-full h-18 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 flex items-center justify-center gap-4 text-white font-black"
              onClick={onGoogleLogin}
            >
              <Globe className="w-5 h-5 text-red-500" /> الدخول عن طريق جوجل
            </Button>

            <div className="mt-10 text-center">
              <p className="text-slate-500 text-sm font-bold">
                {authMode === 'login' ? 'لا تملك حساباً بعد؟ ' : 'لديك حساب بالفعل؟ '}
                <button 
                  onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                  className="text-red-500 hover:text-white transition-colors"
                >
                  {authMode === 'login' ? 'سجل هنا' : 'سجل الدخول'}
                </button>
              </p>
            </div>
            
            <button 
              onClick={() => setAuthMode('landing')}
              className="mt-8 text-[10px] font-black text-slate-800 uppercase tracking-[0.3em] block mx-auto hover:text-red-500 transition-colors"
            >
              ← العودة للرئيسية
            </button>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary selection:bg-accent-red/30 relative">
      <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '100px 100px' }} />

      <div className="fixed top-6 lg:top-8 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-7xl">
        <nav className="glass rounded-[2rem] px-5 sm:px-8 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 premium-gradient-red rounded-xl sm:rounded-2xl flex items-center justify-center shadow-red-glow">
              <Video className="w-5 h-5 sm:w-6 h-6 text-white" />
            </div>
            <span className="text-lg sm:text-2xl font-display font-black tracking-tighter text-white">ملخصات <span className="text-accent-red text-glow">PRO</span></span>
          </div>
          <div className="hidden lg:flex items-center gap-8 text-sm font-black uppercase tracking-widest text-slate-400">
            <a href="#how-it-works" className="hover:text-white transition-colors">كيف نعمل؟</a>
            <a href="#features" className="hover:text-white transition-colors">المميزات</a>
            <a href="#pricing" className="hover:text-white transition-colors">الأسعار</a>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <Button onClick={() => setAuthMode('login')} variant="ghost" size="sm" className="hidden xs:flex text-[10px] sm:text-xs">
              دخول
            </Button>
            <Button onClick={() => setAuthMode('signup')} variant="primary" size="sm" className="px-5 sm:px-8 text-[10px] sm:text-xs">
              ابدأ الآن
            </Button>
          </div>
        </nav>
      </div>

      <section className="relative min-h-screen flex flex-col items-center justify-center pt-24 px-4 overflow-hidden text-right w-full max-w-full">
        <div className="absolute inset-0 z-0">
          <StarField />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(1200px,100%)] h-[min(1200px,100%)] bg-red-600/10 rounded-full blur-[180px] animate-pulse" />
        </div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-7xl relative z-10 space-y-20 mt-20"
        >
          <div className="space-y-8">
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-4 px-10 py-4 rounded-full glass border-white/10 text-white text-[10px] md:text-xs font-black uppercase tracking-[0.4em]"
            >
              <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
              أقوى منصة لصناعة المحتوى في العالم العربي
            </motion.div>
            
            <div className="relative">
              <h1 className="fluid-text-6xl lg:fluid-text-8xl font-display font-black tracking-tighter leading-[0.95] select-none pointer-events-none mix-blend-plus-lighter">
                <span className="block text-white mb-2">احتراف الملخصات</span>
                <motion.span 
                  initial={{ scale: 1.1, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.5, duration: 1, ease: "easeOut" }}
                  className="block text-accent-red text-glow"
                >
                  السينمائية
                </motion.span>
              </h1>
            </div>

            <p className="text-base sm:text-lg md:text-2xl text-slate-400 font-bold leading-relaxed max-w-3xl mx-auto text-balance px-4">
              حوّل استهلاكك للمحتوى إلى <span className="text-white border-b-2 sm:border-b-4 border-accent-red/40 pb-1">مشروع استثماري ضخم</span>. 
              نحن هنا لنضع بين يديك أدوات النجاح والسيطرة على عالم اليوتيوب.
            </p>
            
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 md:gap-6"
            >
              <Button size="lg" variant="primary" glow className="w-full sm:w-auto px-10 lg:px-16 h-18 lg:h-20 text-base lg:text-lg rounded-[1.5rem]" onClick={() => setAuthMode('signup')}>
                ابدأ رحلة الإبداع <Plus className="w-5 h-5 mr-3" />
              </Button>
              <Button size="lg" variant="ghost" className="w-full sm:w-auto px-10 lg:px-12 h-18 lg:h-20 text-base lg:text-lg text-slate-400 hover:text-white border border-white/5 bg-white/5 rounded-[1.5rem]" onClick={() => {
                const works = document.getElementById('featured-works');
                works?.scrollIntoView({ behavior: 'smooth' });
              }}>
                مشاهدة أعمالنا <Film className="w-5 h-5 ml-3" />
              </Button>
            </motion.div>
          </div>

          <div className="mt-32 w-full max-w-7xl px-6 relative z-10" id="featured-works" dir="rtl">
            <div className="flex items-center justify-between mb-12">
              <div className="flex items-center gap-4">
                <div className="w-1.5 h-8 bg-accent-red rounded-full" />
                <h3 className="text-3xl font-display font-black">أحدث أعمالنا 🎬</h3>
              </div>
              <Button variant="ghost" className="text-slate-500 hover:text-white font-black uppercase tracking-widest text-[10px]" onClick={() => {
                  const portfolio = document.getElementById('portfolio-section');
                  portfolio?.scrollIntoView({ behavior: 'smooth' });
              }}>
                مشاهدة المعرض الكامل <ChevronLeft className="w-4 h-4 mr-2" />
              </Button>
            </div>
            <FeaturedWorks />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 relative">
            {[
              { label: 'فيديو مكتمل', value: '15k+' },
              { label: 'تقييم إيجابي', value: '99%' },
              { label: 'صانع محتوى', value: '2.5k' },
              { label: 'ساعة عمل', value: '24/7' },
            ].map((stat, i) => (
              <div key={i} className="text-center group">
                <div className="text-4xl md:text-5xl font-display font-black text-white mb-2 group-hover:text-accent-red transition-colors">{stat.value}</div>
                <div className="text-[10px] md:text-xs text-slate-500 font-black uppercase tracking-[0.3em]">{stat.label}</div>
                <div className="h-1 w-0 group-hover:w-full bg-accent-red mx-auto mt-4 transition-all duration-300" />
              </div>
            ))}
          </div>

      <section id="how-it-works" className="w-full max-w-7xl mx-auto py-32 px-6 relative z-10 overflow-hidden" dir="rtl">
            <div className="text-center mb-20 space-y-6">
              <Badge variant="gold" className="px-6 py-2 text-sm">مسار العمل الإبداعي</Badge>
              <h2 className="text-4xl md:text-7xl font-display font-black tracking-tighter">كيف نغير قواعد <span className="text-accent-red">اللعبة؟</span></h2>
              <p className="text-slate-400 text-xl font-medium max-w-2xl mx-auto">ثلاث خطوات بسيطة تفصلك عن امتلاك قناة يوتيوب احترافية ومربحة.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              {[
                { step: '01', title: 'اختيار العمل', desc: 'حدد الفيلم أو المسلسل الذي ترغب في ملخصه، أو اترك لنا مهمة اختيار "التريند" القادم.', icon: '🎬' },
                { step: '02', title: 'سحر المونتاج', desc: 'يقوم خبراؤنا بكتابة سيناريو عبقري ومونتاج سينمائي يتخطى حقوق النشر بذكاء.', icon: '✨' },
                { step: '03', title: 'الانطلاق والربح', desc: 'استلم الفيديو جاهزاً للنشر بجودة 4K مع تعليق صوتي احترافي، وابدأ بحصد الأرباح.', icon: '🚀' },
              ].map((item, i) => (
                <Card key={i} className="text-center group border-white/5 bg-white/[0.02] hover:bg-white/[0.05] hover:border-accent-red/20 transition-all duration-500 p-10 rounded-[3rem]">
                  <div className="absolute top-10 right-10 text-6xl font-black text-white/[0.03] font-display group-hover:text-white/10 transition-colors">
                    {item.step}
                  </div>
                  <div className="w-24 h-24 rounded-[2rem] bg-gradient-to-br from-white/10 to-transparent flex items-center justify-center text-5xl mx-auto mb-10 shadow-premium group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                    {item.icon}
                  </div>
                  <h3 className="text-3xl font-black mb-6">{item.title}</h3>
                  <p className="text-slate-500 font-bold text-lg leading-relaxed">{item.desc}</p>
                </Card>
              ))}
            </div>
          </section>
        </motion.div>

        <footer className="absolute bottom-12 left-0 right-0 px-12 z-10 flex flex-col md:flex-row items-center justify-between gap-8 py-8 border-t border-white/5 bg-bg-primary/50 backdrop-blur-3xl">
          <div className="flex items-center gap-8 text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">
            <span className="hover:text-white transition-colors cursor-pointer">شروط الخدمة</span>
            <span className="hover:text-white transition-colors cursor-pointer">سياسة الخصوصية</span>
            <span className="hover:text-white transition-colors cursor-pointer">اتفاقية المبدع</span>
          </div>
          <div className="text-[11px] font-black text-slate-700 tracking-[0.2em] uppercase">
            جميع الحقوق محفوظة © {new Date().getFullYear()} ملخصات PRO
          </div>
        </footer>
      </section>

      <div id="portfolio-section" className="py-20 px-6 max-w-7xl mx-auto">
        <PortfolioView />
      </div>
    </div>
  );
}

// --- View Components ---

function FeaturedWorks() {
  const works = [
    { title: 'The Dark Knight', category: 'Action', views: '15M', image: 'https://picsum.photos/seed/batman/800/450' },
    { title: 'Interstellar', category: 'Sci-Fi', views: '22M', image: 'https://picsum.photos/seed/space/800/450' },
    { title: 'Joker', category: 'Drama', views: '12M', image: 'https://picsum.photos/seed/joker/800/450' },
    { title: 'Inception', category: 'Mystery', views: '18M', image: 'https://picsum.photos/seed/dreams/800/450' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
      {works.map((work, i) => (
        <motion.div 
          key={i}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.1 }}
          whileHover={{ y: -10 }}
          className="relative group rounded-[2rem] md:rounded-[2.5rem] overflow-hidden glass shadow-2xl border border-white/5 cursor-pointer"
        >
          <div className="aspect-video w-full overflow-hidden">
            <img 
              src={work.image} 
              alt={work.title} 
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-60 group-hover:opacity-100"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-bg-primary via-transparent to-transparent opacity-90 group-hover:opacity-60 transition-opacity" />
          
          {/* Play Button Overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div 
              whileHover={{ scale: 1.2 }}
              className="w-14 h-14 md:w-20 md:h-20 rounded-full bg-white/10 backdrop-blur-xl border border-white/30 flex items-center justify-center shadow-red-glow"
            >
              <div className="w-10 h-10 md:w-14 md:h-14 rounded-full bg-red-600 flex items-center justify-center shadow-inner">
                <Play className="w-4 h-4 md:w-6 md:h-6 text-white fill-white ml-1" />
              </div>
            </motion.div>
          </div>

          <div className="absolute bottom-6 md:bottom-8 right-6 md:right-8 text-right space-y-2">
            <div className="flex items-center justify-end gap-2">
              <Badge className="bg-red-500/20 text-red-500 border-red-500/30 text-[8px] md:text-[10px] whitespace-nowrap">{work.views} مشاهدة 🔥</Badge>
              <Badge variant="danger" className="py-0 px-2 text-[8px]">{work.category}</Badge>
            </div>
            <h4 className="text-xl md:text-2xl font-black text-white tracking-tight">{work.title}</h4>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function DashboardView({ profile, orders, setActiveTab, showModal }: { profile: UserProfile | null, orders: Order[], setActiveTab: (t: string) => void, showModal: ShowModalFn }) {
  const stats = [
    { label: 'رصيد العملات', value: profile?.coins || 0, icon: Wallet, color: 'text-accent-gold', bg: 'bg-accent-gold/10' },
    { label: 'فيديوهات مكتملة', value: orders.filter(o => o.status === 'completed').length, icon: Play, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'طلبات نشطة', value: orders.filter(o => o.status === 'in-progress' || o.status === 'pending').length, icon: Zap, color: 'text-accent-red', bg: 'bg-accent-red/10' },
    { label: 'شبكة الدعوات', value: profile?.invitedCount || 0, icon: Handshake, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  ];

  return (
    <div className="space-y-12 pb-20 w-full max-w-7xl mx-auto overflow-x-hidden">
      {/* 🚀 Welcome & Stats Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Huge CTA */}
        <div className="lg:col-span-8 relative group overflow-hidden rounded-[2.5rem] md:rounded-[3rem] bg-gradient-to-br from-red-600 via-red-500 to-red-900 p-8 md:p-14 shadow-2xl flex flex-col justify-between min-h-[400px] md:min-h-[500px]">
          <div className="absolute top-0 right-0 w-64 h-64 md:w-96 md:h-96 bg-white/10 rounded-full -mr-24 -mt-24 md:-mr-32 md:-mt-32 blur-[80px] md:blur-[100px] animate-pulse" />
          
          <div className="relative z-10 space-y-6">
            <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-md">إبداع بلا حدود 🚀</Badge>
            <h3 className="fluid-text-4xl md:fluid-text-6xl font-display font-black text-white leading-[1.1] tracking-tighter">
              اصنع محتواك <br /> <span className="text-white/80">العالمي اليوم</span>
            </h3>
            <p className="text-white/70 text-base md:text-lg font-medium max-w-lg">حوّل أي فكرة إلى فيديو احترافي يجذب آلاف المشتركين بضغطة واحدة.</p>
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row gap-4 mt-12 md:mt-0">
            <Button 
              size="lg" 
              className="w-full sm:w-auto bg-white text-red-600 font-black px-12 h-16 md:h-20 text-base md:text-xl hover:scale-105 shadow-2xl transition-all rounded-[1.5rem]"
              onClick={() => setActiveTab('orders')}
            >
              <Video className="w-6 h-6 ml-3" /> اطلب ملخص جديد
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              className="w-full sm:w-auto border-white/20 bg-white/5 text-white backdrop-blur-md px-10 h-16 md:h-20 text-base md:text-xl hover:bg-white/10 rounded-[1.5rem]"
              onClick={() => setActiveTab('portfolio')}
            >
              نماذج سابقة
            </Button>
          </div>
        </div>

        {/* Right Column: Mini Bento Stats */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
          {stats.slice(0, 2).map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1, type: "spring" }}
            >
              <Card className="h-full aspect-[4/3] lg:aspect-auto group hover:border-white/20 transition-all duration-500 flex flex-col justify-center items-center text-center p-8">
                <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 shadow-lg", stat.bg)}>
                  <stat.icon className={cn("fluid-icon", stat.color)} strokeWidth={2.5} />
                </div>
                <div>
                  <p className="text-4xl md:text-5xl font-display font-black tracking-tighter text-white mb-2 group-hover:text-accent-red transition-colors">
                    {stat.value}
                  </p>
                  <p className="text-[10px] md:text-xs font-black text-slate-500 uppercase tracking-[0.3em]">{stat.label}</p>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Remaining Stats Strip */}
      <div className="responsive-grid-sm">
        {stats.slice(2).map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: (i + 2) * 0.1, type: "spring" }}
          >
            <Card className="p-8 aspect-[4/3] flex flex-col items-center justify-center text-center group hover:border-white/10 transition-all">
               <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110", stat.bg)}>
                  <stat.icon className={cn("w-5 h-5", stat.color)} strokeWidth={2.5} />
               </div>
               <p className="text-3xl font-display font-black text-white mb-1 group-hover:text-accent-red transition-colors">{stat.value}</p>
               <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{stat.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* 📊 Content & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left: Transactions/Orders */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div className="flex items-center gap-4">
              <div className="w-2 h-8 bg-accent-red rounded-full" />
              <h3 className="text-3xl font-display font-black tracking-tighter">النشاط الأخير</h3>
            </div>
            <Button variant="ghost" onClick={() => setActiveTab('orders')} className="text-slate-500 hover:text-white font-bold group">
              سجل الطلبات <ChevronLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            </Button>
          </div>
          
          <div className="space-y-4">
            {orders.slice(0, 5).map((order, i) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="group p-1"
              >
                <div className="glass-card flex items-center justify-between p-6 rounded-[2rem] border-white/5 group-hover:border-accent-red/20 group-hover:bg-white/[0.03] transition-all duration-300">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 rounded-[1.25rem] bg-accent-red/10 border border-accent-red/20 flex items-center justify-center text-accent-red group-hover:scale-110 transition-transform shadow-red-glow">
                      <Video className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="font-black text-xl text-white mb-1 group-hover:text-accent-red transition-colors">{order.name}</p>
                      <div className="flex items-center gap-3">
                        <Badge variant="secondary" className="text-[10px] py-0 px-2">{order.type === 'movie' ? 'فيلم' : `مسلسل (${order.episode})`}</Badge>
                        <span className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">{new Date(order.createdAt).toLocaleDateString('ar-EG')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-left hidden sm:block">
                      <p className="text-[10px] text-slate-600 font-black uppercase tracking-widest mb-1 text-right">الحالة</p>
                      <div className="flex items-center justify-end gap-2">
                        {order.status === 'completed' ? (
                          <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        ) : (
                          <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                        )}
                        <span className={cn("text-xs font-black", order.status === 'completed' ? 'text-emerald-500' : 'text-orange-500')}>
                          {order.status === 'completed' ? 'تم التنفيذ' : 'جاري العمل'}
                        </span>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-accent-red hover:text-white transition-all">
                      <ChevronLeft className="w-6 h-6" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
            
            {orders.length === 0 && (
              <div className="text-center py-24 glass-card rounded-[3rem] border-dashed border-white/10 bg-white/[0.02]">
                <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-8 border border-white/5">
                  <Video className="w-10 h-10 text-slate-700" />
                </div>
                <h4 className="text-2xl font-black mb-4">لا توجد طلبات بعد</h4>
                <p className="text-slate-500 font-medium mb-10 max-w-sm mx-auto">ابدأ رحلة النجاح على يوتيوب واطلب أول ملخص احترافى الآن بأسعار تنافسية.</p>
                <Button variant="primary" glow size="lg" onClick={() => setActiveTab('orders')} className="rounded-2xl px-12 h-14">
                  اطلب الآن <Rocket className="w-5 h-5 mr-3" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Insights & Quick Ads */}
        <div className="space-y-10">
          <div className="p-10 rounded-[3rem] bg-gradient-to-br from-bg-sidebar to-bg-primary border border-white/5 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-accent-gold/10 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-accent-gold/20 transition-colors" />
            <div className="relative z-10 space-y-6 text-right">
              <div className="w-14 h-14 bg-accent-gold/10 rounded-2xl flex items-center justify-center text-accent-gold shadow-gold-glow mb-4">
                <Handshake className="w-7 h-7" />
              </div>
              <h4 className="text-2xl font-display font-black">نظام الربح النشط</h4>
              <p className="text-slate-400 text-sm leading-relaxed font-medium">شارك رابط الدعوة الخاص بك مع أصدقائك واحصل على <span className="text-accent-gold font-black">20 عملة</span> على كل عملية شحن يقومون بها.</p>
              <div className="bg-black/40 p-3 rounded-2xl border border-white/5 flex items-center justify-between gap-4">
                <Button variant="ghost" size="sm" className="bg-accent-gold/10 text-accent-gold hover:bg-accent-gold text-[10px] font-black h-8 px-4 rounded-xl">نسخ الرابط</Button>
                <span className="text-[10px] text-slate-500 font-bold truncate">PRO-REF-2026</span>
              </div>
            </div>
          </div>

          <div className="p-10 rounded-[3rem] bg-white/[0.02] border border-white/5 flex flex-col items-center text-center space-y-6">
            <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-500 animate-bounce">
              <Zap className="w-8 h-8" />
            </div>
            <h4 className="text-2xl font-display font-black">توصية اليوم</h4>
            <p className="text-slate-400 text-sm font-medium">الأفلام الوثائقية تحقق نمواً بنسبة <span className="text-accent-red font-black">+45%</span> هذا الشهر. نوصيك باستهداف هذا المجال.</p>
            <Button variant="outline" className="w-full rounded-2xl h-14 text-sm font-black border-white/10 hover:bg-white/5">
              عرض المزيد من النصائح
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileView({ profile }: { profile: UserProfile | null }) {
  if (!profile) return null;
  
  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col gap-2">
        <h2 className="text-4xl font-display font-black">الملف الشخصي 👤</h2>
        <p className="text-slate-400">إدارة معلوماتك الشخصية وإعدادات الحساب.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-1 border-white/5 bg-gradient-to-br from-white/[0.02] to-transparent p-10 flex flex-col items-center text-center space-y-6">
          <div className="relative group">
            <div className="w-32 h-32 rounded-full bg-accent-red/20 border border-accent-red/30 flex items-center justify-center text-accent-red text-5xl font-black shadow-2xl shadow-red-900/20 group-hover:scale-105 transition-transform">
              {profile.username[0]}
            </div>
            <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-emerald-500 rounded-full border-4 border-bg-primary flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-black">{profile.username}</h3>
            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-1">{profile.role === 'admin' ? 'مدير النظام' : 'عضو مفعل'}</p>
          </div>
          <div className="w-full pt-6 border-t border-white/5 space-y-4">
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-500">تاريخ الانضمام</span>
              <span className="text-white font-bold">{profile.createdAt?.toDate().toLocaleDateString('ar-EG')}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-500">كود الدعوة</span>
              <span className="px-3 py-1 bg-white/5 rounded-lg font-mono text-accent-red font-black select-all">{profile.referralCode}</span>
            </div>
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-8">
          <Card className="p-8 border-white/5 bg-white/[0.01]">
            <h4 className="text-xl font-black mb-8 pb-4 border-b border-white/5">المعلومات الشخصية</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-2">البريد الإلكتروني</label>
                <div className="w-full bg-white/[0.02] border border-white/5 rounded-2xl px-6 py-4 text-slate-300 font-medium">
                  {profile.email}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-2">الرصيد الكلي</label>
                <div className="w-full bg-white/[0.02] border border-white/5 rounded-2xl px-6 py-4 text-accent-gold font-black text-lg">
                  {profile.coins} عملة ذهبية
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-2">عدد الدعوات الناجحة</label>
                <div className="w-full bg-white/[0.02] border border-white/5 rounded-2xl px-6 py-4 text-white font-black">
                  {profile.invitedCount} صديق
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-2">رتبة الحساب</label>
                <div className="w-full bg-red-500/10 border border-red-500/20 rounded-2xl px-6 py-4 text-red-400 font-black">
                  PRO User
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-8 border-white/5 bg-gradient-to-r from-red-600/10 to-transparent">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-2xl bg-red-600 flex items-center justify-center shadow-lg shadow-red-900/40">
                <Rocket className="w-8 h-8 text-white" />
              </div>
              <div className="flex-1">
                <h4 className="text-xl font-black">جاهز للانطلاق العالمي؟</h4>
                <p className="text-slate-400 text-sm mt-1">اشترك في باقاتنا المميزة وابدأ رحلة الربح الحقيقي من يوتيوب.</p>
              </div>
              <Button className="bg-white text-red-600 font-black hover:bg-slate-200">اكتشف الباقات</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function OrdersView({ orders, setActiveTab, profile, showModal }: { orders: Order[], setActiveTab: (t: string) => void, profile: UserProfile | null, showModal: ShowModalFn }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const handleOpenDrawer = () => setIsModalOpen(true);
    window.addEventListener('open-order-drawer', handleOpenDrawer);
    return () => window.removeEventListener('open-order-drawer', handleOpenDrawer);
  }, []);

  const [formData, setFormData] = useState({
    type: 'movie' as 'movie' | 'series',
    name: '',
    episode: '',
    duration: 5,
    language: 'العربية',
    customLanguage: '',
    dialect: 'العربية الفصحى'
  });

  const cost = calculateOrderCost(formData.duration, profile?.hasUsedWelcomeOffer || false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !profile) return;

    try {
      if (profile.coins < cost) {
        showModal({
          type: 'error',
          title: 'رصيد غير كافٍ',
          message: 'برجاء شحن الحساب لإتمام الطلب'
        });
        return;
      }

      const isFirstOfferUsed = !profile.hasUsedWelcomeOffer && formData.duration === 5;

      await addDoc(collection(db, 'orders'), {
        userId: auth.currentUser.uid,
        userEmail: auth.currentUser.email,
        ...formData,
        cost,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        coins: profile.coins - cost,
        hasUsedWelcomeOffer: profile.hasUsedWelcomeOffer || isFirstOfferUsed
      });

      setIsModalOpen(false);
      setFormData({ 
        type: 'movie', 
        name: '', 
        episode: '', 
        duration: 5,
        language: 'العربية',
        customLanguage: '',
        dialect: 'العربية الفصحى'
      });
      showModal({
        type: 'success',
        title: 'تهانينا! ✨',
        message: 'تم استلام طلبك وبدأنا العمل عليه بالفعل. يمكنك متابعة الحالة من سجل الطلبات.'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    }
  };

  return (
    <div className="space-y-12 pb-20">
      {/* 🎬 Header Section */}
      <div className="relative group overflow-hidden rounded-[3rem] glass-card border-white/5 p-10 md:p-14 flex flex-col md:flex-row items-center justify-between gap-10">
        <div className="absolute top-0 left-0 w-64 h-64 bg-accent-red/5 rounded-full -ml-32 -mt-32 blur-[100px]" />
        
        <div className="relative z-10 text-center md:text-right space-y-4">
          <Badge variant="danger" className="animate-pulse">خدمات الإنتاج الفني 🎞️</Badge>
          <h2 className="text-4xl md:text-6xl font-display font-black tracking-tighter">سجل الطلبات</h2>
          <p className="text-slate-400 text-lg font-medium max-w-lg">جميع أعمالك تحت سقف واحد. تابع التنفيذ، حمل الفيديوهات، واستمتع بجودة PRO.</p>
        </div>

        <div className="relative z-10">
          <Button 
            onClick={() => setIsModalOpen(true)}
            size="xl"
            variant="primary"
            glow
            className="px-12 h-20 text-xl font-black rounded-[2rem] shadow-red-glow"
          >
            <Plus className="w-8 h-8 ml-3" /> اطلب ملخص جديد
          </Button>
        </div>
      </div>

      {/* 📦 Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 ">
        {orders.map((order, i) => (
          <motion.div
            key={order.id}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card key={order.id} className="relative overflow-hidden group transition-all duration-500 hover:scale-[1.02] hover:border-accent-red/30 p-0 flex flex-col h-full border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent shadow-xl">
              {/* Status Header */}
              <div className="p-8 pb-4 flex items-center justify-between">
                <div className="w-14 h-14 rounded-2xl bg-accent-red/10 flex items-center justify-center text-accent-red border border-accent-red/20 shadow-red-glow">
                  <Video className="w-7 h-7" />
                </div>
                <Badge 
                  variant={order.status === 'completed' ? 'success' : order.status === 'in-progress' ? 'warning' : 'default'}
                  className="px-5 py-2 rounded-full font-black text-[10px]"
                >
                  {order.status === 'completed' ? 'تم التسليم ✨' : order.status === 'in-progress' ? 'جاري التنفيذ ⏳' : 'تحت المراجعة 🔎'}
                </Badge>
              </div>
              
              <div className="p-8 pt-4 flex-1 space-y-8">
                <div>
                  <h4 className="text-2xl font-black mb-3 tracking-tighter line-clamp-2 leading-tight group-hover:text-accent-red transition-colors">{order.name}</h4>
                  <div className="flex flex-wrap gap-2">
                     <Badge variant="secondary" className="bg-white/5 text-[10px] py-0">{order.type === 'movie' ? 'فيلم سينمائي' : `مسلسل (${order.episode})`}</Badge>
                     <Badge variant="secondary" className="bg-accent-red/10 text-accent-red text-[10px] py-0">{order.duration} دقيقة</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-5 rounded-3xl bg-white/[0.02] border border-white/5 group-hover:bg-white/5 transition-colors">
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] mb-2">اللغة المطلوبة</p>
                    <p className="text-sm font-black text-white">{order.language}</p>
                  </div>
                  <div className="p-5 rounded-3xl bg-white/[0.02] border border-white/5 group-hover:bg-white/5 transition-colors">
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] mb-2">اللهجة</p>
                    <p className="text-sm font-black text-white">{order.dialect}</p>
                  </div>
                </div>

                {order.adminNotes && (
                  <div className="p-6 rounded-3xl bg-accent-gold/5 border border-accent-gold/10">
                    <p className="text-[10px] font-black text-accent-gold uppercase tracking-tighter mb-2 flex items-center gap-2">
                       <MessageSquare className="w-3 h-3" /> ملاحظة المختص:
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed font-medium italic">"{order.adminNotes}"</p>
                  </div>
                )}
              </div>

              <div className="mt-auto p-8 bg-white/[0.02] border-t border-white/5 flex items-center justify-between">
                <div className="flex flex-col">
                  <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mb-1">التكلفة</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-display font-black text-accent-red">{order.cost}</span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">عملة</span>
                  </div>
                </div>
                
                {order.status === 'completed' && order.downloadUrl ? (
                  <Button 
                    variant="primary"
                    glow
                    className="rounded-2xl h-14 px-8 shadow-red-glow"
                    onClick={() => window.open(order.downloadUrl, '_blank')}
                  >
                    <Download className="w-5 h-5 ml-2" /> تحميل
                  </Button>
                ) : (
                  <div className="flex flex-col items-end gap-1">
                     <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">تاريخ الطلب</p>
                     <span className="text-xs font-bold text-slate-400">{new Date(order.createdAt).toLocaleDateString('ar-EG')}</span>
                  </div>
                )}
              </div>

              <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-accent-red/5 rounded-full blur-[80px] group-hover:bg-accent-red/10 transition-colors pointer-events-none" />
            </Card>
          </motion.div>
        ))}
        {orders.length === 0 && (
          <div className="col-span-full py-40 glass-3d rounded-[4rem] border-dashed border-white/10 flex flex-col items-center justify-center space-y-8 text-center bg-white/[0.01]">
            <div className="w-32 h-32 rounded-full bg-white/5 flex items-center justify-center border border-white/10 animate-float">
              <Video className="w-16 h-16 text-slate-800" />
            </div>
            <div className="space-y-3">
              <h3 className="text-3xl font-display font-black">قائمة الطلبات باهتة...</h3>
              <p className="text-slate-500 max-w-sm font-medium">ابدأ رحلة صناعة المحتوى الخاصة بك اليوم. نحن بانتظار أول فكرة منك لتحويلها إلى إبداع سينمائي.</p>
            </div>
            <Button onClick={() => setIsModalOpen(true)} className="px-12 h-16 rounded-3xl bg-accent-red hover:bg-red-500 shadow-red-glow text-lg font-black">
              اطلب ملخصك الأول 🎬
            </Button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100]">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: "spring", damping: 30, stiffness: 300, mass: 0.8 }}
              className="absolute inset-0 bg-bg-sidebar overflow-y-auto"
            >
              <div className="max-w-4xl mx-auto min-h-screen p-8 md:p-16 flex flex-col">
                <div className="flex items-center justify-between mb-16">
                  <div className="flex items-center gap-8">
                    <div className="w-16 h-16 premium-gradient-red rounded-3xl flex items-center justify-center shadow-red-glow">
                      <Video className="w-8 h-8 text-white" strokeWidth={3} />
                    </div>
                    <div>
                      <h3 className="text-4xl md:text-6xl font-display font-black tracking-tighter">طلب خدمة جديدة</h3>
                      <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-2">تكوين المواصفات الفنية للعمل القادم</p>
                    </div>
                  </div>
                  <button onClick={() => setIsModalOpen(false)} className="w-16 h-16 bg-white/5 hover:bg-red-500 hover:text-white rounded-3xl flex items-center justify-center transition-all shadow-xl">
                    <X className="w-8 h-8" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="flex-1 space-y-16 pb-20">
                  {/* Type Selection */}
                  <div className="space-y-6">
                    <p className="px-4 text-[13px] font-black text-slate-500 uppercase tracking-[0.3em]">تصنيف المنتج الإبداعي</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, type: 'movie' })}
                        className={cn(
                          "p-10 rounded-[2.5rem] font-display font-black text-2xl transition-all flex flex-col items-start gap-4 border-2 group",
                          formData.type === 'movie' 
                            ? "bg-accent-red border-red-400 text-white shadow-2xl shadow-red-500/30" 
                            : "bg-white/5 border-white/5 text-slate-500 hover:border-white/10 hover:bg-white/[0.08]"
                        )}
                      >
                        <Film className={cn("w-10 h-10 mb-2", formData.type === 'movie' ? "text-white" : "text-slate-700")} />
                        فيلم سينمائي
                        <p className={cn("text-xs font-bold font-sans", formData.type === 'movie' ? "text-white/80" : "text-slate-600")}>ملخص كامل لأحداث الفيلم بجودة سينمائية</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, type: 'series' })}
                        className={cn(
                          "p-10 rounded-[2.5rem] font-display font-black text-2xl transition-all flex flex-col items-start gap-4 border-2 group",
                          formData.type === 'series' 
                            ? "bg-accent-red border-red-400 text-white shadow-2xl shadow-red-500/30" 
                            : "bg-white/5 border-white/5 text-slate-500 hover:border-white/10 hover:bg-white/[0.08]"
                        )}
                      >
                        <PlaySquare className={cn("w-10 h-10 mb-2", formData.type === 'series' ? "text-white" : "text-slate-700")} />
                        مسلسل تلفزيوني
                        <p className={cn("text-xs font-bold font-sans", formData.type === 'series' ? "text-white/80" : "text-slate-600")}>تغطية شاملة لحلقات المسلسل أو المواسم</p>
                      </button>
                    </div>
                  </div>

                  {/* Name & Episode */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-4">
                      <label className="px-6 text-[13px] font-black text-slate-500 uppercase tracking-[0.3em]">اسم العمل الفني</label>
                      <input
                        required
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full bg-white/5 border-2 border-white/5 rounded-[2rem] px-8 py-6 text-xl font-black focus:outline-none focus:border-accent-red transition-all shadow-inner"
                        placeholder="e.g. Tenet"
                      />
                    </div>

                    {formData.type === 'series' && (
                      <div className="space-y-4">
                        <label className="px-6 text-[13px] font-black text-slate-500 uppercase tracking-[0.3em]">رقم الحلقة / الموسم</label>
                        <input
                          required
                          type="text"
                          value={formData.episode}
                          onChange={(e) => setFormData({ ...formData, episode: e.target.value })}
                          className="w-full bg-white/5 border-2 border-white/5 rounded-[2rem] px-8 py-6 text-xl font-black focus:outline-none focus:border-accent-red transition-all shadow-inner"
                          placeholder="e.g. S01 E05"
                        />
                      </div>
                    )}
                  </div>

                  {/* Language & Dialect */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-4">
                      <label className="px-6 text-[13px] font-black text-slate-500 uppercase tracking-[0.3em]">لغة السرد والتعليق</label>
                      <div className="relative">
                        <select
                          value={formData.language}
                          onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                          className="w-full bg-bg-sidebar border-2 border-white/5 rounded-[2rem] px-8 py-6 text-xl font-black focus:outline-none focus:border-accent-red transition-all appearance-none shadow-inner"
                        >
                          <option value="العربية">العربية 🇸🇦</option>
                          <option value="الإنجليزية">الإنجليزية 🇺🇸</option>
                          <option value="الفرنسية">الفرنسية 🇫🇷</option>
                          <option value="الألمانية">الألمانية 🇩🇪</option>
                          <option value="أخرى">لغة أخرى 🌐</option>
                        </select>
                        <Globe className="absolute left-8 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-700 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <label className="px-6 text-[13px] font-black text-slate-500 uppercase tracking-[0.3em]">اللهجة / نبرة الصوت</label>
                      <select
                        value={formData.dialect}
                        onChange={(e) => setFormData({ ...formData, dialect: e.target.value })}
                        className="w-full bg-bg-sidebar border-2 border-white/5 rounded-[2rem] px-8 py-6 text-xl font-black focus:outline-none focus:border-accent-red transition-all appearance-none shadow-inner"
                      >
                        <option value="العربية الفصحى">العربية الفصحى</option>
                        <option value="المصرية">العامية المصرية</option>
                        <option value="الخليجية">العامية الخليجية</option>
                        <option value="المغاربية">العامية المغربية</option>
                        <option value="الشامية">العامية الشامية</option>
                      </select>
                    </div>
                  </div>

                  {/* Duration Range */}
                  <div className="space-y-8">
                    <div className="flex justify-between items-end px-6">
                      <label className="text-[13px] font-black text-slate-500 uppercase tracking-[0.3em]">المدة السينمائية المطلوبة</label>
                      <div className="text-right">
                        <span className="text-5xl font-display font-black text-accent-red">{formData.duration} <span className="text-lg uppercase">دقيقة</span></span>
                      </div>
                    </div>
                    <div className="px-6">
                      <input
                        type="range"
                        min="5"
                        max="120"
                        step="5"
                        value={formData.duration}
                        onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                        className="w-full h-4 bg-white/5 rounded-full appearance-none cursor-pointer accent-accent-red shadow-inner border-2 border-white/5"
                      />
                      <div className="flex justify-between text-[11px] text-slate-600 font-black mt-6 uppercase tracking-[0.3em]">
                        <span>5 دقائق (ملخص سريع)</span>
                        <span>120 دقيقة (تجربة كاملة)</span>
                      </div>
                    </div>
                  </div>

                  {/* Pricing / CTA */}
                  <div className="p-12 md:p-16 rounded-[4rem] bg-gradient-to-br from-white/[0.03] to-transparent border-2 border-white/5 flex flex-col md:flex-row items-center justify-between gap-12 relative overflow-hidden shadow-3xl">
                    <div className="absolute inset-0 bg-red-600/5 blur-[100px] -z-10" />
                    {!profile?.hasUsedWelcomeOffer && formData.duration === 5 && (
                      <motion.div 
                        initial={{ y: -20 }}
                        animate={{ y: 0 }}
                        className="absolute top-0 right-1/2 translate-x-1/2 bg-emerald-500 text-white text-xs font-black px-10 py-3 rounded-b-3xl shadow-2xl flex items-center gap-3"
                      >
                        <Zap className="w-4 h-4" /> عرض الترحيب: خصم 50% فعال 🎉
                      </motion.div>
                    )}
                    <div className="text-center md:text-right">
                      <p className="text-[14px] font-black text-slate-500 uppercase tracking-[0.4em] mb-4">تكلفة الإنتاج النهائية</p>
                      <div className="flex items-baseline justify-center md:justify-end gap-3">
                        <span className="text-7xl font-display font-black text-white">{cost}</span>
                        <span className="text-xl font-bold text-slate-600 uppercase tracking-widest">عملة</span>
                      </div>
                    </div>
                    <Button 
                      variant="primary" 
                      glow 
                      className="w-full md:w-auto h-24 px-20 rounded-[2.5rem] text-2xl font-black shadow-red-glow hover:scale-105 transition-transform"
                    >
                      تأكيد وحجز الطلب الآن 🎬
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function WalletView({ profile, topups, showModal }: { profile: UserProfile | null, topups: TopUp[], showModal: ShowModalFn }) {
  const [activeWalletTab, setActiveWalletTab] = useState<'topup' | 'history'>('topup');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    amount: 10,
    screenshotUrl: '',
    senderNumber: '',
    paymentMethod: 'cash'
  });

  const coinsToReceive = (formData.amount || 0) * COIN_VALUE;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, screenshotUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !formData.screenshotUrl) return;

    try {
      await addDoc(collection(db, 'topups'), {
        userId: auth.currentUser.uid,
        amount: formData.amount,
        coins: coinsToReceive,
        screenshotUrl: formData.screenshotUrl,
        senderNumber: formData.senderNumber || 'غير محدد',
        paymentMethod: formData.paymentMethod,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      setIsModalOpen(false);
      setFormData({ amount: 10, screenshotUrl: '', senderNumber: '', paymentMethod: 'cash' });
      showModal({
        type: 'success',
        title: 'تم إرسال طلب الشحن! 🔥',
        message: 'تم إرسال طلب الشحن بنجاح 🔥 سيتم تفعيل رصيدك فور مراجعة التحويل.',
        onConfirm: () => setActiveWalletTab('history')
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'topups');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showModal({
      type: 'success',
      title: 'تم النسخ!',
      message: 'تم نسخ الرابط/الرقم بنجاح! ✅'
    });
  };

  return (
    <div className="space-y-12 pb-20 w-full max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-red-500" />
            </div>
            <span className="text-xs font-black uppercase tracking-widest text-red-500/60">مركز الإدارة المالية</span>
          </div>
          <h2 className="fluid-text-4xl md:fluid-text-6xl font-display font-black tracking-tighter">المحفظة <span className="text-red-500">الرقمية</span> 💳</h2>
          <p className="text-slate-500 font-medium max-w-xl">تحكم في رصيدك، اشحن عملاتك، وتابع معاملاتك المالية بكل شفافية وأمان.</p>
        </div>
        <Button 
          glow
          size="lg"
          onClick={() => setIsModalOpen(true)} 
          className="w-full md:w-auto h-20 px-16 rounded-[1.5rem] bg-red-600 hover:bg-red-500 text-xl font-black shadow-2xl shadow-red-900/40 transition-transform hover:scale-105"
        >
          <Plus className="w-7 h-7 ml-3" /> شحن الرصيد الآن
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Main Balance Card */}
        <div className="lg:col-span-12 xl:col-span-12 2xl:col-span-4 self-start">
          <Card className="relative overflow-hidden p-0 border-none bg-gradient-to-br from-red-600 to-red-900 shadow-[0_30px_100px_-20px_rgba(220,38,38,0.3)] group aspect-[2/1] md:aspect-auto">
            <div className="absolute top-0 right-0 w-64 h-64 md:w-96 md:h-96 bg-white/10 rounded-full -mr-32 -mt-32 blur-[80px] group-hover:scale-110 transition-transform duration-700" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/20 rounded-full -ml-24 -mb-24 blur-[60px]" />
            
            <div className="p-10 md:p-14 relative z-10 h-full flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <p className="text-xs md:text-sm font-black text-white/60 uppercase tracking-widest">إجمالي الرصيد</p>
                  <div className="flex items-baseline gap-4">
                    <span className="text-7xl md:text-8xl lg:text-9xl font-display font-black text-white drop-shadow-2xl">{profile?.coins || 0}</span>
                    <span className="text-2xl font-bold text-white/50">عملة</span>
                  </div>
                </div>
                <div className="fluid-icon-lg rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
                  <Activity className="w-1/2 h-1/2 text-white animate-pulse" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-8 md:mt-0">
                <div className="p-6 rounded-3xl bg-black/20 backdrop-blur-sm border border-white/10">
                  <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2">حالة الحساب</p>
                  <div className="text-sm md:text-base font-black text-emerald-400 flex items-center gap-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                    نشط وآمن
                  </div>
                </div>
                <div className="p-6 rounded-3xl bg-black/20 backdrop-blur-sm border border-white/10">
                  <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2">قيمة الصرف</p>
                  <p className="text-sm md:text-base font-black text-white whitespace-nowrap">20 عملة = 1$</p>
                </div>
              </div>
            </div>
          </Card>
              <Button variant="secondary" className="w-full h-14 bg-white/10 hover:bg-white/20 border-white/10 text-white rounded-xl backdrop-blur-md mt-8">
                 تحميل تقرير المعاملات 📄
              </Button>
            </div>

          {/* Tips Section */}
          <div className="mt-8 p-10 rounded-[3rem] bg-white/[0.02] border border-white/5 space-y-8">
            <h4 className="text-2xl font-black flex items-center gap-3">
              <Zap className="w-6 h-6 text-accent-gold" /> نصيحة مالية ذكية
            </h4>
            <p className="text-slate-500 text-base md:text-lg leading-relaxed font-medium">
              شحن مبالغ أكبر يمنحك سرعة فائقة في معالجة طلبات الفيديوهات، حيث يحظى أصحاب الأرصدة المرتفعة بأولوية قصوى في طابور التنفيذ الرقمي.
            </p>
            <div className="flex items-center gap-3 text-red-500 text-sm font-black uppercase tracking-widest cursor-pointer group hover:opacity-80 transition-opacity">
              تعرف على نظام الأولوية <ArrowRight className="w-4 h-4 group-hover:translate-x-[-4px] transition-transform" />
            </div>
          </div>

        {/* Transaction History */}
        <div className="lg:col-span-12 xl:col-span-12 2xl:col-span-8 space-y-10">
           <div className="flex items-center justify-between border-b border-white/5 pb-6">
              <h3 className="text-3xl font-display font-black tracking-tighter">سجل المعاملات</h3>
              <Badge variant="secondary" className="px-5 h-8 flex items-center gap-2">
                <Clock className="w-3.5 h-3.5" /> تحديث حي
              </Badge>
           </div>

           <div className="space-y-6">
            {topups.length > 0 ? (
              topups.map((topup) => (
                <Card key={topup.id} className="p-8 transition-all hover:translate-x-[-8px] hover:border-red-500/20 group cursor-default">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                    <div className="flex items-center gap-8">
                      <div className={cn(
                        "w-20 h-20 rounded-[1.75rem] flex items-center justify-center text-3xl shadow-xl border shrink-0",
                        topup.status === 'approved' ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                        topup.status === 'pending' ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                        "bg-red-500/10 text-red-500 border-red-500/20"
                      )}>
                        {topup.status === 'approved' ? <TrendingUp className="w-10 h-10" /> : <Clock className="w-10 h-10" />}
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-4">
                          <h4 className="text-2xl font-black">شحن عملات</h4>
                          <span className="text-[10px] font-black uppercase text-slate-700 bg-white/5 px-3 py-1 rounded-lg">#{topup.id.slice(-6)}</span>
                        </div>
                        <p className="text-slate-500 font-bold text-sm">
                          {topup.paymentMethod === 'cash' ? 'فودافون كاش' : 'بينانس باي'} • {topup.createdAt?.toDate().toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-12 border-t md:border-t-0 pt-6 md:pt-0 border-white/5">
                      <div className="text-right">
                        <p className="text-3xl font-black text-white">+{topup.coins}</p>
                        <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">المبلغ {topup.amount}$</p>
                      </div>
                      <div className="min-w-[140px] flex justify-end">
                        <Badge 
                          variant={topup.status === 'approved' ? 'success' : topup.status === 'pending' ? 'warning' : 'error'}
                          className="px-6 py-3 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] shadow-xl"
                        >
                          {topup.status === 'approved' ? 'عملية ناجحة' : topup.status === 'pending' ? 'قيد المراجعة' : 'تم الرفض'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <div className="py-32 glass-3d rounded-[4rem] border-dashed border-white/10 flex flex-col items-center justify-center space-y-10 text-center">
                <div className="fluid-icon-lg rounded-full bg-white/5 flex items-center justify-center border border-white/5">
                  <Wallet className="w-1/2 h-1/2 text-slate-800" />
                </div>
                <div className="space-y-4 px-6">
                  <h3 className="text-3xl font-black">لا توجد عمليات نشطة</h3>
                  <p className="text-slate-500 max-w-sm mx-auto text-lg font-medium">ابدأ الآن بتنشيط محفظتك الرقمية واستمتع بخدمات PRO الحصرية.</p>
                  <div className="pt-6">
                    <Button onClick={() => setIsModalOpen(true)} className="h-16 px-12 rounded-2xl">اشحن محفظتك الآن</Button>
                  </div>
                </div>
              </div>
            )}
           </div>
        </div>
      </div>

      {/* TopUp Sidebar */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 flex justify-end z-[200] overflow-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 200 }}
              className="relative w-full max-w-2xl bg-bg-sidebar border-r md:border-l border-white/10 h-full shadow-[0_0_100px_rgba(0,0,0,1)] flex flex-col"
            >
              <div className="p-10 md:p-14 space-y-10 flex-1 overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-3xl font-display font-black">بوابة <span className="text-red-500">الشحن الآمن</span></h3>
                    <p className="text-slate-500 font-medium mt-2">اشحن رصيدك عبر وسائل الدفع المعتمدة عالمياً.</p>
                  </div>
                  <button onClick={() => setIsModalOpen(false)} className="w-14 h-14 flex items-center justify-center bg-white/5 hover:bg-red-500 hover:text-white rounded-[1.25rem] transition-all">
                    <X className="fluid-icon text-slate-400" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-8">
                  {/* Payment Methods */}
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { id: 'cash', label: 'فودافون كاش', sub: 'Vodafone Cash', icon: Wallet, color: 'red' },
                      { id: 'binance', label: 'بينانس باي', sub: 'Binance Pay', icon: Zap, color: 'gold' }
                    ].map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, paymentMethod: method.id })}
                        className={cn(
                          "relative p-6 rounded-[2rem] border-2 transition-all duration-300 flex flex-col items-center gap-3 group",
                          formData.paymentMethod === method.id 
                            ? (method.color === 'red' ? "bg-red-500/10 border-red-500 shadow-2xl shadow-red-500/10" : "bg-accent-gold/10 border-accent-gold shadow-2xl shadow-accent-gold/10")
                            : "bg-white/5 border-white/5 hover:bg-white/[0.08]"
                        )}
                      >
                        <div className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110",
                          formData.paymentMethod === method.id 
                             ? (method.color === 'red' ? "bg-red-600 shadow-xl" : "bg-accent-gold shadow-xl")
                             : "bg-white/10"
                        )}>
                          <method.icon className={cn("w-5 h-5", formData.paymentMethod === method.id ? (method.color === 'red' ? 'text-white' : 'text-black') : 'text-slate-500')} />
                        </div>
                        <div className="text-center">
                          <p className={cn("text-sm font-black", formData.paymentMethod === method.id ? (method.color === 'red' ? 'text-red-500' : 'text-accent-gold') : 'text-slate-400')}>{method.label}</p>
                          <p className="text-[10px] font-bold opacity-30 uppercase tracking-widest">{method.sub}</p>
                        </div>
                        {formData.paymentMethod === method.id && (
                          <div className={cn("absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full border-4 border-bg-sidebar flex items-center justify-center", method.color === 'red' ? 'bg-red-500' : 'bg-accent-gold')}>
                            <CheckCircle2 className="w-2 h-2 text-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Payment Details Card */}
                  <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-white/[0.03] to-transparent border border-white/5 relative overflow-hidden group">
                     <div className="absolute top-0 right-0 p-3 bg-white/5 rounded-bl-2xl text-[10px] font-black text-slate-500 uppercase tracking-widest">بيانات التحويل الحالية</div>
                     <div className="flex flex-col md:flex-row items-center justify-between gap-8 pt-4">
                        <div className="space-y-4 text-center md:text-right">
                           <div className="flex items-center justify-center md:justify-start gap-2">
                             <ShieldCheck className={cn("w-5 h-5", formData.paymentMethod === 'cash' ? "text-red-400" : "text-accent-gold")} />
                             <span className="text-xs font-black uppercase tracking-widest text-slate-500">حساب رسمي معتمد</span>
                           </div>
                           <div>
                              <p className="text-4xl font-mono font-black text-white tracking-tighter">
                                {formData.paymentMethod === 'cash' ? '201551450854' : '933100775'}
                              </p>
                              <p className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.3em] mt-1">الرجاء نسخ الرقم بدقة</p>
                           </div>
                        </div>
                        <Button 
                          onClick={() => copyToClipboard(formData.paymentMethod === 'cash' ? '201551450854' : '933100775')}
                          className={cn("h-16 px-10 rounded-2xl font-black text-lg gap-3", formData.paymentMethod === 'cash' ? 'bg-red-600 hover:bg-red-500' : 'bg-accent-gold hover:bg-amber-400 text-black')}
                        >
                          <Copy className="w-5 h-5" /> نسخ الرقم
                        </Button>
                     </div>
                  </div>

                  {/* Form Inputs */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-4">مبلغ التحويل ($)</label>
                      <div className="relative">
                        <DollarSign className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                        <input
                          required
                          type="number"
                          min="1"
                          value={isNaN(formData.amount) ? '' : formData.amount}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setFormData({ ...formData, amount: isNaN(val) ? 0 : val });
                          }}
                          className="w-full bg-white/[0.03] border border-white/10 rounded-[1.5rem] pl-14 pr-6 py-5 focus:outline-none focus:ring-2 focus:ring-red-500/30 transition-all font-black text-2xl"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-4">{formData.paymentMethod === 'cash' ? 'رقم الهاتف المحول منه' : 'اسم حسابك في بينانس'}</label>
                      <input
                        required
                        type="text"
                        placeholder={formData.paymentMethod === 'cash' ? "01xxxxxxxxx" : "اسم المستخدم"}
                        value={formData.senderNumber}
                        onChange={(e) => setFormData({ ...formData, senderNumber: e.target.value })}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-[1.5rem] px-8 py-5 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all font-mono text-xl"
                      />
                    </div>
                  </div>

                  {/* Receipt Upload */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-4">إيصال التحويل (لقطة شاشة)</label>
                    <div className="relative group">
                      <input
                        required
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                      />
                      <div className={cn(
                        "w-full rounded-[2.5rem] border-2 border-dashed transition-all duration-500 flex flex-col items-center justify-center p-12 gap-4",
                        formData.screenshotUrl ? "bg-emerald-500/5 border-emerald-500/30" : "bg-white/[0.02] border-white/10 group-hover:border-red-500/40 group-hover:bg-red-500/[0.02]"
                      )}>
                        {formData.screenshotUrl ? (
                          <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-emerald-500/50">
                              <img src={formData.screenshotUrl} className="w-full h-full object-cover" alt="Preview" />
                            </div>
                            <div>
                               <p className="text-emerald-400 font-black">تم إرفاق الإيصال بنجاح ✨</p>
                               <p className="text-xs text-slate-500">انقر لتعديل الملف المستند</p>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Plus className="w-8 h-8 text-slate-600" />
                            </div>
                            <div className="text-center">
                              <p className="text-lg font-black text-slate-300">ارفع صورة الإيصال</p>
                              <p className="text-sm text-slate-500 mt-1">يجب أن تكون الصورة واضحة وتظهر تفاصيل العملية</p>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Summary & Submit */}
                  <div className="p-8 rounded-[2.5rem] bg-gradient-to-r from-red-600 to-red-900 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -ml-16 -mt-16" />
                    <div>
                      <p className="text-xs font-black text-white/60 uppercase tracking-widest mb-1">المبلغ الذي ستم استقباله</p>
                      <div className="flex items-baseline gap-3">
                        <span className="text-5xl font-display font-black text-white">{coinsToReceive}</span>
                        <span className="text-lg font-bold text-white/50">عملة رقمية</span>
                      </div>
                    </div>
                    <Button 
                      disabled={!formData.screenshotUrl}
                      className="w-full md:w-auto h-20 px-14 rounded-3xl text-xl font-black bg-white text-red-700 hover:bg-slate-100 shadow-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
                    >
                      تأكيد عملية الشحن <ArrowRight className="w-6 h-6 mr-2 group-hover:translate-x-[-4px] transition-transform" />
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ReferralsView({ profile, showModal }: { profile: UserProfile | null, showModal: ShowModalFn }) {
  const referralLink = `${window.location.origin}?ref=${profile?.referralCode}`;
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareOnWhatsApp = () => {
    const text = `انضم إلي في أكبر منصة لملخصات الأفلام والمسلسلات الحصرية! سجل من خلالي واحصل على 5 عملات مجانية لتجربة الخدمة: ${referralLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="space-y-12 pb-20 w-full overflow-x-hidden">
      {/* Header Section */}
      <div className="text-center max-w-3xl mx-auto space-y-6 px-4">
        <motion.div 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-black uppercase tracking-widest mb-4"
        >
          <Gift className="w-5 h-5 shrink-0" /> برنامج سفراء المنصة (المكافآت)
        </motion.div>
        <h2 className="text-4xl md:text-6xl lg:text-7xl font-display font-black tracking-tight leading-tight">
          شارك <span className="text-red-500 text-glow">النجاح</span>.. وارربح <span className="text-red-500">عملات</span> 🎁
        </h2>
        <p className="text-slate-400 text-lg md:text-2xl leading-relaxed font-medium">
          نظام الدعوات الحصري لدينا يسمح لك ولأصدقائك بالحصول على مكافآت فورية بمجرد انضمامهم للمجتمع.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-10">
        {/* Referral Card */}
        <div className="xl:col-span-5">
           <Card className="relative overflow-hidden p-0 border-none bg-gradient-to-br from-bg-sidebar to-bg-primary shadow-2xl h-full group rounded-[2.5rem] md:rounded-[3rem]">
             <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 rounded-full blur-[80px] -mr-32 -mt-32" />
             
             <div className="p-8 md:p-10 relative z-10 space-y-10">
                <div className="flex items-center justify-between gap-4">
                   <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl md:rounded-3xl bg-red-600 flex items-center justify-center shadow-xl">
                      <Share2 className="w-8 h-8 md:w-10 md:h-10 text-white" />
                   </div>
                   <div className="text-right flex-1">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">كود الدعوة الخاص بك</p>
                      <p className="text-2xl md:text-3xl font-display font-black text-white truncate">{profile?.referralCode || '----'}</p>
                   </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xl md:text-2xl font-black">رابط الانتشار السريع</h3>
                  <p className="text-slate-500 text-xs md:text-sm leading-relaxed font-medium">انسخ الرابط أدناه وشاركه في مجموعات الواتساب أو تليجرام للحصول على أقصى عدد من الدعوات.</p>
                  
                  <div className="relative group/link">
                    <div className="flex bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden focus-within:border-red-500/50 transition-colors">
                      <div className="flex-1 px-4 md:px-6 py-4 md:py-5 text-xs md:text-sm font-mono truncate text-slate-300 select-all">
                        {referralLink}
                      </div>
                      <button 
                        onClick={copyToClipboard}
                        className={cn(
                          "px-6 md:px-8 transition-all flex items-center justify-center shrink-0",
                          copied ? "bg-emerald-600 text-white" : "bg-red-600 hover:bg-red-500 text-white"
                        )}
                      >
                        {copied ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 md:gap-6 pb-2">
                   <div className="p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] bg-white/[0.03] border border-white/5 text-center space-y-1">
                      <p className="text-[9px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">إجمالي المدعوين</p>
                      <div className="flex items-center justify-center gap-1 md:gap-2">
                        <Users className="w-3 h-3 md:w-4 md:h-4 text-red-500" />
                        <span className="text-2xl md:text-4xl font-display font-black text-white">{profile?.invitedCount || 0}</span>
                      </div>
                   </div>
                   <div className="p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] bg-emerald-500/5 border border-emerald-500/10 text-center space-y-1">
                      <p className="text-[9px] md:text-[10px] font-black text-emerald-500 uppercase tracking-widest leading-none mb-1">مكافأة الدعوة</p>
                      <div className="flex items-center justify-center gap-1 md:gap-2">
                        <DollarSign className="w-3 h-3 md:w-4 md:h-4 text-emerald-500" />
                        <span className="text-2xl md:text-4xl font-display font-black text-white">5</span>
                      </div>
                   </div>
                </div>

                <Button 
                  glow
                  onClick={shareOnWhatsApp}
                  className="w-full h-16 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-lg gap-3 rounded-2xl"
                >
                  <MessageSquare className="w-6 h-6" /> مشاركة عبر واتساب 📲
                </Button>
             </div>
           </Card>
        </div>

        {/* Process Map */}
        <div className="xl:col-span-7 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black">رحلة الربح من الدعوات</h3>
            <div className="flex items-center gap-2 text-xs font-black text-slate-500 uppercase tracking-widest">
              <Zap className="w-4 h-4 text-accent-gold" /> نظام ذكي ومضمون
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { 
                step: '01', 
                icon: Rocket,
                title: 'نشر الرابط الحصري', 
                desc: 'شارك الرابط الخاص بك مع المهتمين بصناعة السينما والمحتوى المرئي لضمان أعلى نسبة قبول.',
                color: 'red'
              },
              { 
                step: '02', 
                icon: UserPlus,
                title: 'عملية التسجيل الذكي', 
                desc: 'بمجرد تسجيل العميل من خلالك، يتم ربط حسابه بنظامك تلقائياً لضمان حقوقك المالية.',
                color: 'blue'
              },
              { 
                step: '03', 
                icon: ShieldCheck,
                title: 'مراجعة الموثوقية', 
                desc: 'يقوم نظامنا بمراجعة آلية للحسابات الجديدة لضمان موثوقية الدعوات وجودة المجتمع.',
                color: 'gold'
              },
              { 
                step: '04', 
                icon: Gift,
                title: 'استلم المكافأة الـ VIP', 
                desc: 'تضاف العملات لحسابك وللمدعو فوراً، ويمكنك استخدامها فوراً لطلب خدمات الإنتاج.',
                color: 'emerald'
              },
            ].map((item, i) => (
              <Card key={i} className="p-8 border-white/5 bg-white/[0.01] hover:bg-white/[0.03] transition-all relative overflow-hidden group h-full">
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/[0.02] rounded-full blur-3xl group-hover:bg-red-600/5 transition-colors" />
                <div className="relative z-10 flex flex-col h-full gap-6">
                  <div className="flex items-center justify-between">
                    <div className={cn(
                      "w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg",
                      i === 0 ? "bg-red-600" : i === 1 ? "bg-blue-600" : i === 2 ? "bg-amber-500" : "bg-emerald-600"
                    )}>
                      <item.icon className="w-7 h-7" />
                    </div>
                    <span className="text-4xl font-display font-black text-white/5 opacity-50">{item.step}</span>
                  </div>
                  <div>
                    <h4 className="text-xl font-black mb-2">{item.title}</h4>
                    <p className="text-slate-500 text-sm leading-relaxed font-medium">{item.desc}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Social Proof Section */}
          <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-red-600/10 to-transparent border border-red-500/10 flex items-center gap-8 group">
             <div className="w-20 h-20 rounded-full bg-red-600/20 flex items-center justify-center shrink-0 shadow-inner group-hover:scale-110 transition-transform">
               <Handshake className="w-10 h-10 text-red-500" />
             </div>
             <div>
                <h4 className="text-2xl font-black mb-1">لقد دفعنا أكثر من 50,000 عملة مجانية!</h4>
                <p className="text-slate-400 font-medium">سفراؤنا هم سر نجاحنا، انضم إليهم الآن وكن جزءاً من أكبر ثورة في صناعة المحتوى.</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PortfolioView() {
  const [activeCategory, setActiveCategory] = useState('all');

  const categories = [
    { id: 'all', label: 'جميع الأعمال' },
    { id: 'movies', label: 'ملخصات سينمائية 🎥' },
    { id: 'foreign', label: 'محتوى عالمي 🌍' },
    { id: 'viral', label: 'أعمال فيروسية 🔥' }
  ];

  const portfolioVideos = [
    { id: 'Zl7W4BIOMSA', category: 'viral', title: 'Interstellar Viral Edit', views: '25M' },
    { id: 'uTshmWcRbq8', category: 'movies', title: 'Masterpiece Summary', views: '12M' },
    { id: 'jhn7nWlUIVY', category: 'foreign', title: 'Global Coverage', views: '8M' },
    { id: 'D6wkv6Ad66w', category: 'viral', title: 'Edge of Tomorrow', views: '15M' },
    { id: 'futKwPqJTgc', category: 'movies', title: 'Inception Style', views: '20M' },
    { id: 'cqZrFTwsHAg', category: 'foreign', title: 'European Cinema', views: '5M' },
    { id: 'Nqa_SeWpGvg', category: 'movies', title: 'Classic Rewind', views: '9M' },
    { id: 'p3wNILHJ7Pw', category: 'viral', title: 'Anime Evolution', views: '32M' },
    { id: '7i01Qb_nqrI', category: 'foreign', title: 'Asian Spotlight', views: '11M' },
    { id: 'EOgRRGoYAH4', category: 'movies', title: 'Drama Deep Dive', views: '7M' },
    { id: 'JZ0Wr4pkNV4', category: 'viral', title: 'Sci-Fi Future', views: '19M' },
    { id: 'CvT1wTj1NzE', category: 'foreign', title: 'World View', views: '6M' },
    { id: 'osueZdlvAos', category: 'movies', title: 'Horror Night', views: '14M' },
    { id: 'ElPcdpqLCus', category: 'viral', title: 'Fast & Furious', views: '21M' },
    { id: '5hGGvGez0cg', category: 'foreign', title: 'Culture Trip', views: '4M' },
    { id: 'k5b_dBGkVKY', category: 'movies', title: 'Oscar Winners', views: '10M' },
    { id: 'LaorPp85SPI', category: 'viral', title: 'Action Packed', views: '28M' },
    { id: 'IsXzpB5Gk90', category: 'foreign', title: 'Hidden Gems', views: '3.5M' },
    { id: 'yDXtrCbT81U', category: 'viral', title: 'Social Sensation', views: '45M' },
    { id: 'EDfCFgy0z6c', category: 'foreign', title: 'Documentary Style', views: '2.8M' },
  ];

  const filteredVideos = activeCategory === 'all' 
    ? portfolioVideos 
    : portfolioVideos.filter(v => v.category === activeCategory);

  return (
    <div className="space-y-16 md:space-y-24 pb-20 w-full overflow-x-hidden pt-6 max-w-7xl mx-auto">
      {/* Cinematic Hero */}
      <div className="relative min-h-[50vh] sm:min-h-[60vh] lg:min-h-[70vh] rounded-[3rem] md:rounded-[5rem] overflow-hidden group mx-4 sm:mx-0 shadow-3xl">
        <div className="absolute inset-0">
          <img 
            src="https://picsum.photos/seed/cinema/1920/1080?blur=4" 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[30s]" 
            alt="Hero Background" 
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-bg-primary via-bg-primary/30 to-transparent" />
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[4px]" />
        </div>
        
        <div className="relative h-full flex flex-col items-center justify-center text-center p-8 md:p-16 lg:p-24 space-y-10 md:space-y-14 group/hero">
           <motion.div 
             initial={{ scale: 0.9, opacity: 0 }}
             animate={{ scale: 1, opacity: 1 }}
             className="px-10 md:px-12 py-3 md:py-4 rounded-full bg-red-600/20 backdrop-blur-xl border border-red-500/30 text-red-500 font-black text-xs md:text-sm uppercase tracking-[0.4em] shadow-premium"
           >
              معرض الإبداع السينمائي 🏆
           </motion.div>
           <h2 className="fluid-text-4xl sm:fluid-text-6xl md:fluid-text-9xl font-display font-black tracking-tighter leading-none max-w-6xl text-white text-glow">
             نصنع <span className="text-red-500">المستحيل</span> لجمهورك 🎬
           </h2>
           <p className="text-lg md:text-2xl text-slate-300 max-w-4xl leading-relaxed font-bold px-6">
              تصفح مكتبة من الفيديو الإبداعي، حيث تتحول الدقائق إلى <span className="text-white font-black underline decoration-red-500/50 decoration-4 underline-offset-8">قصص خالدة</span> تجتاح منصات التواصل الاجتماعي.
           </p>
           
           <div className="flex flex-wrap justify-center gap-4 md:gap-6 pt-6 px-4">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={cn(
                    "px-10 md:px-14 py-4 md:py-5 rounded-2xl md:rounded-[2.5rem] text-xs md:text-sm font-black transition-all duration-500 border-2 backdrop-blur-2xl uppercase tracking-widest",
                    activeCategory === cat.id 
                      ? "bg-red-600 border-red-500 text-white shadow-red-glow scale-110 rotate-1" 
                      : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10 hover:border-white/30 hover:text-white"
                  )}
                >
                  {cat.label}
                </button>
              ))}
           </div>
        </div>
      </div>

      {/* Video Grid */}
      <motion.div 
        layout
        className="responsive-grid px-4 sm:px-0"
      >
        <AnimatePresence mode="popLayout">
          {filteredVideos.map((video, index) => (
            <motion.div
              layout
              key={video.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.5, delay: index * 0.05 }}
            >
                <Card className="p-0 overflow-hidden glass-3d border-white/5 hover:border-red-500/40 transition-all duration-700 hover:-translate-y-4 rounded-[3rem] shadow-2xl group flex flex-col h-full">
                  <div className="aspect-video w-full relative overflow-hidden">
                    <iframe
                      src={`https://www.youtube.com/embed/${video.id}`}
                      title={video.title}
                      className="w-full h-full border-0 group-hover:scale-[1.05] transition-transform duration-700"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                    ></iframe>
                    {/* Decorative Overlay */}
                    <div className="absolute inset-0 pointer-events-none border-t border-white/10 z-10" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-10 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="p-8 md:p-10 space-y-6 text-right flex-1 flex flex-col justify-between" dir="rtl">
                     <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex flex-wrap gap-2">
                            <Badge className="bg-red-500/10 text-red-500 border-red-500/20 text-[10px] font-black px-4 py-1.5">{video.views} مليون مشاهدة 🔥</Badge>
                            <span className={cn(
                              "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/5 shadow-inner",
                              video.category === 'viral' ? "bg-red-500/10 text-red-500" :
                              video.category === 'foreign' ? "bg-blue-500/10 text-blue-500" :
                              "bg-amber-500/10 text-amber-500"
                            )}>
                              {video.category === 'viral' ? 'عمل فيروسي 🔥' : video.category === 'foreign' ? 'محتوى عالمي 🌏' : 'ملخص سينمائي 🎥'}
                            </span>
                          </div>
                          <Activity className="w-5 h-5 text-red-500 animate-pulse shrink-0" />
                        </div>
                        <h4 className="text-2xl md:text-3xl font-black tracking-tight text-white group-hover:text-red-500 transition-colors leading-tight">{video.title}</h4>
                     </div>
                     
                     <div className="pt-6 border-t border-white/5 flex items-center justify-between">
                        <div className="flex items-center -space-x-3">
                           {[1,2,3].map(i => (
                             <div key={i} className="w-8 h-8 rounded-full border-2 border-bg-sidebar bg-slate-800 shadow-xl overflow-hidden">
                                <img src={`https://picsum.photos/seed/view-${video.id}-${i}/50/50`} alt="viewer" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                             </div>
                           ))}
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600">
                           {[1, 2, 3, 4, 5].map(s => <Sparkles key={s} className="w-3.5 h-3.5 text-accent-gold shadow-gold-glow animate-pulse" />)}
                        </div>
                     </div>
                  </div>
                </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
function SupportView({ complaints, user, showModal }: { complaints: Complaint[], user: FirebaseUser, showModal: ShowModalFn }) {
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'complaints'), {
        userId: user.uid,
        message,
        status: 'open',
        createdAt: serverTimestamp()
      });
      setMessage('');
      showModal({
        type: 'success',
        title: 'تم الإرسال!',
        message: 'تم إرسال رسالتك بنجاح. فريق الدعم الفني سيتواصل معك قريباً جداً.'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'complaints');
    } finally {
      setIsSubmitting(false);
    }
  };

  const faqs = [
    { q: "ما هي مدة تنفيذ الطلب؟", a: "تتراوح مدة التنفيذ بين 24 إلى 72 ساعة حسب حجم الباقة المختارة." },
    { q: "هل الفيديوهات حصرية لي؟", a: "نعم، نقوم بعمل محتوى فريد ومخصص لكل عميل لضمان عدم وجود مشاكل في حقوق الطبع والنشر." },
    { q: "كيف أحصل على رصيد إضافي؟", a: "يمكنك شحن رصيدك من صفحة المحفظة عبر وسائل الدفع المتاحة أو استبدال كود الهدية." }
  ];

  return (
    <div className="space-y-16 pb-20">
      {/* Header Splash */}
      <div className="relative overflow-hidden rounded-[4rem] bg-gradient-to-br from-bg-primary via-bg-primary/40 to-bg-primary p-12 md:p-20 text-center border border-white/5 shadow-3xl">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-accent-red/10 rounded-full blur-[120px] -mr-64 -mt-64 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-600/5 rounded-full blur-[120px] -ml-64 -mb-64" />
        
        <div className="relative z-10 space-y-10">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-24 h-24 bg-accent-red/10 rounded-[2.5rem] border border-accent-red/20 flex items-center justify-center text-accent-red mx-auto shadow-red-glow mb-8"
          >
            <Headphones className="w-12 h-12" />
          </motion.div>
          <h2 className="text-6xl md:text-8xl font-display font-black tracking-tighter leading-none">
            دائماً <span className="text-red-500 text-glow">معك</span> 🤝
          </h2>
          <p className="text-xl md:text-3xl text-slate-400 max-w-4xl mx-auto leading-relaxed font-medium">
            فريق الدعم الفني متواجد على مدار الساعة لضمان أفضل تجربة لك. <br className="hidden md:block" /> لا تتردد في طرح أي تساؤل يخطر ببالك.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* FAQs & Direct Support */}
        <div className="lg:col-span-7 space-y-12 text-right">
          <div className="space-y-8">
            <div className="flex items-center gap-4 mb-4 justify-end md:justify-start">
              <h3 className="text-3xl font-black text-white">الأسئلة الأكثر شيوعاً</h3>
              <HelpCircle className="w-8 h-8 text-accent-red" />
            </div>
            
            <div className="grid grid-cols-1 gap-6">
              {faqs.map((faq, i) => (
                <Card key={i} className="p-10 group hover:border-red-500/20 transition-all duration-500 glass-3d border-white/5 bg-white/[0.01]">
                  <div className="flex items-start gap-6">
                    <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center text-accent-red font-black shrink-0 text-xl border border-white/5">
                      {i + 1}
                    </div>
                    <div className="space-y-3">
                      <h4 className="text-2xl font-black text-white group-hover:text-red-500 transition-colors uppercase leading-tight">{faq.q}</h4>
                      <p className="text-slate-500 text-lg leading-relaxed font-medium">{faq.a}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          <div className="p-10 glass-3d rounded-[3.5rem] border border-white/10 flex flex-col md:flex-row items-center gap-10 group relative overflow-hidden">
             <div className="absolute inset-0 bg-accent-red/5 translate-y-full group-hover:translate-y-0 transition-transform duration-700" />
             <div className="relative z-10 w-24 h-24 rounded-[2rem] bg-accent-red/10 flex items-center justify-center text-accent-red group-hover:scale-110 transition-transform shadow-red-glow shrink-0">
                <MessageSquare className="w-12 h-12" />
             </div>
             <div className="relative z-10 space-y-2 text-center md:text-right">
                <h4 className="text-2xl font-black text-white">تحتاج لرد لحظي؟</h4>
                <p className="text-slate-400 text-lg font-medium">تواصل معنا عبر واتساب للحصول على دعم مخصص وفوري.</p>
                <div className="pt-4">
                  <a href="https://wa.me/201010784716" target="_blank" rel="noreferrer" className="inline-flex items-center gap-3 px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black transition-all shadow-xl shadow-emerald-950/40">
                    محادثة واتساب سريعة <ChevronLeft className="w-5 h-5" />
                  </a>
                </div>
             </div>
          </div>
        </div>

        {/* Form Section */}
        <div className="lg:col-span-5 space-y-8">
           <Card className="p-10 glass-3d border-white/5 relative overflow-hidden group rounded-[3.5rem] shadow-2xl">
             <div className="absolute inset-0 bg-gradient-to-br from-red-600/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
             <div className="relative z-10 space-y-10">
               <div className="space-y-3">
                 <h3 className="text-3xl font-black text-white tracking-tight text-right">أرسل رسالة للإدارة</h3>
                 <p className="text-slate-500 text-lg font-medium text-right">ردنا خلال ساعتين عمل فقط كحد أقصى.</p>
               </div>

               <form onSubmit={handleSubmit} className="space-y-8">
                 <div className="space-y-3">
                   <label className="text-xs font-black text-slate-600 uppercase tracking-widest px-4 block text-right">تفاصيل مشكلتك أو استفسارك</label>
                   <textarea
                     required
                     value={message}
                     onChange={(e) => setMessage(e.target.value)}
                     className="w-full bg-slate-950/50 border border-white/10 rounded-[2.5rem] px-8 py-7 min-h-[220px] focus:outline-none focus:border-red-500/50 transition-all resize-none text-white placeholder:text-slate-800 text-lg font-medium"
                     placeholder="اشرح لنا كيف يمكننا إبهارك اليوم..."
                   />
                 </div>
                 <Button 
                   type="submit" 
                   disabled={isSubmitting}
                   className="w-full h-24 text-2xl font-black rounded-[2.5rem] bg-accent-red hover:bg-red-500 shadow-2xl shadow-red-950/50 relative overflow-hidden group/btn"
                 >
                   <div className="absolute inset-0 bg-white/10 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300" />
                   <span className="relative z-10 flex items-center justify-center gap-4">
                     {isSubmitting ? 'جاري الإرسال...' : (
                       <>إرسال الطلب الآن <Send className="w-8 h-8" /></>
                     )}
                   </span>
                 </Button>
               </form>

               {/* Tickets History */}
               <div className="pt-10 border-t border-white/5 space-y-8">
                 <div className="flex items-center justify-between px-4">
                   <Badge variant="secondary" className="px-3 py-1 bg-white/5 text-slate-500 border-white/10">{complaints.length} تذكرة</Badge>
                   <h4 className="font-black text-slate-500 uppercase text-xs tracking-[0.2em]">تذاكر الدعم السابقة</h4>
                 </div>
                 <div className="max-h-[350px] overflow-y-auto space-y-6 custom-scrollbar pr-2">
                   {complaints.map((c) => (
                     <div key={c.id} className="p-8 rounded-[2.5rem] bg-white/[0.02] border border-white/5 space-y-5 hover:border-white/10 transition-colors group/msg relative overflow-hidden">
                       <div className="absolute inset-0 bg-gradient-to-r from-white/[0.02] to-transparent opacity-0 group-hover/msg:opacity-100 transition-opacity" />
                       <div className="flex justify-between items-center relative z-10">
                         <Badge variant={c.status === 'open' ? 'warning' : 'success'} className="px-4 py-1.5 text-[10px] font-black uppercase tracking-widest">
                           {c.status === 'open' ? 'قيد المعالجة ⏳' : 'تم الرد بنجاح ✅'}
                         </Badge>
                         <span className="text-[10px] text-slate-600 font-bold">{c.createdAt?.toDate().toLocaleDateString('ar-EG')}</span>
                       </div>
                       <p className="text-sm text-slate-300 leading-relaxed font-medium relative z-10 text-right">{c.message}</p>
                       {c.reply && (
                         <div className="p-6 rounded-[2rem] bg-emerald-500/5 border border-emerald-500/10 relative z-10">
                           <div className="flex items-center gap-2 mb-3 text-emerald-400 justify-end">
                             <span className="text-[11px] font-black uppercase tracking-tighter">رد الإدارة</span>
                             <ShieldCheck className="w-4 h-4" />
                           </div>
                           <p className="text-sm text-slate-400 italic text-right leading-relaxed">"{c.reply}"</p>
                         </div>
                       )}
                     </div>
                   ))}
                   {complaints.length === 0 && (
                     <div className="text-center py-16 glass-3d rounded-[3rem] border-dashed border-white/10 opacity-30">
                       <MessageSquare className="w-14 h-14 mx-auto mb-4 text-slate-700" />
                       <p className="text-sm font-black uppercase tracking-widest">لا توجد رسائل سابقة</p>
                     </div>
                   )}
                 </div>
               </div>
             </div>
           </Card>
        </div>
      </div>
    </div>
  );
}

function ShareGiftContent({ profile, setActiveTab }: { profile: UserProfile | null, setActiveTab: (t: string) => void }) {
  const [copying, setCopying] = useState(false);
  const [copyingLink, setCopyingLink] = useState(false);
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);

  const referralLink = `${window.location.origin}?ref=${profile?.referralCode}`;

  const sharedText = `🔥 موقع ملخصات PRO يقدم تجربة فريدة لصناع المحتوى! 🔥
نحول لك أي مسلسل أو فيلم لملخص احترافي بضغطة زر واحدة. 🎥✨
الآن يمكنك البدء مجاناً والحصول على هدايا ترحيبية.
جرب الموقع من هنا: ${referralLink}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(sharedText);
    setCopying(true);
    setTimeout(() => setCopying(false), 2000);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopyingLink(true);
    setTimeout(() => setCopyingLink(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setScreenshots(Array.from(e.target.files));
    }
  };

  const handleSubmit = async () => {
    if (screenshots.length < 50) {
      alert("يرجى تحميل 50 سكرين شوت كحد أدنى");
      return;
    }
    setUploading(true);
    try {
      // Simulating file upload to URLs
      const fakeUrls = screenshots.map((f, i) => `https://picsum.photos/seed/${f.name}-${i}/800/600`);
      
      await addDoc(collection(db, 'shareTasks'), {
        userId: auth.currentUser?.uid,
        userEmail: auth.currentUser?.email,
        screenshotUrls: fakeUrls,
        screenshotsCount: screenshots.length,
        status: 'pending',
        rewardCoins: 10,
        createdAt: serverTimestamp()
      });
      setSuccess(true);
    } catch (error) {
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  if (success) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center space-y-10 py-24 bg-emerald-500/5 rounded-[4rem] border border-emerald-500/20 max-w-4xl mx-auto"
      >
        <div className="w-32 h-32 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto text-emerald-500 animate-bounce shadow-emerald-glow">
          <CheckCircle2 className="w-16 h-16" />
        </div>
        <div className="space-y-6 px-6">
          <h2 className="fluid-text-4xl font-black text-white">تم استلام طلبك بنجاح! 🎉</h2>
          <p className="text-slate-400 text-lg md:text-xl leading-relaxed font-medium max-w-2xl mx-auto">
            يقوم فريقنا الآن بمراجعة الـ 50 سكرين شوت. <br /> ستصلك الـ <span className="text-accent-gold font-black">10 عملات</span> فور الموافقة على صحة النشر.
          </p>
        </div>
        <Button size="xl" className="rounded-3xl h-20 px-16 group" onClick={() => window.location.reload()}>
           العودة للهدايا <ChevronLeft className="w-6 h-6 mr-3 group-hover:-translate-x-1 transition-transform" />
        </Button>
      </motion.div>
    );
  }

  return (
    <div className="space-y-20 w-full max-w-7xl mx-auto">
      <section className="relative overflow-hidden rounded-[3rem] md:rounded-[5rem] bg-gradient-to-br from-blue-950 via-bg-primary to-bg-primary p-10 md:p-24 lg:p-32 text-center border border-white/5 shadow-3xl group">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-600/5 rounded-full -mr-48 -mt-48 blur-[150px] animate-pulse" />
        <div className="relative z-10 space-y-12">
          <div className="inline-flex items-center gap-3 px-10 py-4 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs md:text-sm font-black uppercase tracking-[0.4em] mx-auto shadow-2xl">
            <Share2 className="w-6 h-6" />
            هدية النشر الجماعي
          </div>
          <h1 className="fluid-text-6xl md:fluid-text-8xl font-display font-black tracking-tighter leading-none text-glow-sm">
            انشر و <span className="text-blue-400">اربح</span> 🚀
          </h1>
          <p className="text-lg md:text-2xl text-slate-400 max-w-5xl mx-auto leading-relaxed font-bold px-4">
            شارك موقعنا في مجموعات <span className="text-white font-black underline decoration-blue-500/50 underline-offset-4 decoration-4">يوتيوب على فيسبوك</span> (50 مجموعة) واحصل فوراً على <span className="text-accent-gold font-black bg-white/5 px-6 py-2 rounded-2xl border border-white/5">10 كوينز</span> في محفظتك الرقمية.
          </p>
        </div>
      </section>

      <div className="responsive-grid">
        <Card className="aspect-[4/3] p-10 space-y-8 group relative overflow-hidden flex flex-col justify-between border-blue-500/10 hover:border-blue-500/30 transition-all">
          <div className="space-y-6">
             <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400 font-display font-black text-3xl shadow-inner group-hover:scale-110 transition-transform">1</div>
             <div className="space-y-4">
                <h3 className="text-2xl font-black">رابط الإحالة</h3>
                <p className="text-slate-500 font-medium">استخدم هذا الرابط في النشر لضمان احتساب المكافآت لك تلقائياً.</p>
             </div>
          </div>
          <div className="relative p-6 bg-black/40 rounded-3xl border border-white/5 group transition-all min-h-[140px] flex flex-col justify-center">
            <p className="text-slate-400 break-all font-mono text-[10px] md:text-xs leading-relaxed mb-6 text-center">
              {referralLink}
            </p>
            <Button 
              size="lg"
              variant="outline"
              onClick={handleCopyLink}
              className="w-full rounded-2xl h-14 font-black uppercase tracking-widest bg-blue-500/10 border-blue-500/20 text-blue-400 hover:bg-blue-500 hover:text-white transition-all shadow-lg"
            >
              {copyingLink ? <CheckCircle2 className="w-5 h-5 ml-3" /> : <Copy className="w-5 h-5 ml-3" />}
              {copyingLink ? 'تم النسخ' : 'نسخ رابط الربح'}
            </Button>
          </div>
        </Card>

        <Card className="aspect-[4/3] p-10 space-y-8 group relative overflow-hidden flex flex-col justify-between border-white/5 hover:border-blue-500/20 transition-all">
          <div className="space-y-6">
             <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400 font-display font-black text-3xl shadow-inner group-hover:scale-110 transition-transform">2</div>
             <div className="space-y-4">
                <h3 className="text-2xl font-black">نص الشرح</h3>
                <p className="text-slate-500 font-medium">انسخ هذا النص وضعه مع الرابط في المجموعات المستهدفة.</p>
             </div>
          </div>
          <div className="relative p-8 bg-black/40 rounded-3xl border border-white/5 group transition-all flex-1 min-h-[180px] flex items-center">
            <p className="text-slate-400 whitespace-pre-wrap leading-relaxed font-medium text-xs md:text-sm text-right">
              {sharedText.slice(0, 150)}...
            </p>
            <button 
              onClick={handleCopy}
              className="absolute top-6 left-6 w-14 h-14 bg-white/5 hover:bg-blue-600 rounded-2xl flex items-center justify-center text-white transition-all active:scale-90 group-hover:shadow-blue-glow"
            >
              {copying ? <CheckCircle2 className="w-7 h-7 text-emerald-400" /> : <Copy className="w-7 h-7" />}
            </button>
          </div>
        </Card>

        <Card className="aspect-[4/3] p-10 space-y-8 group relative overflow-hidden flex flex-col justify-between border-white/5 hover:border-blue-500/20 transition-all">
          <div className="space-y-6">
            <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400 font-display font-black text-3xl shadow-inner group-hover:scale-110 transition-transform">3</div>
            <div className="space-y-4">
                <h3 className="text-2xl font-black">إثبات النشر</h3>
                <p className="text-slate-500 font-medium">ارفع السكرينات لـ 50 مجموعة تم النشر بها للمراجعة.</p>
            </div>
          </div>
          <div className="space-y-6">
            <div className="relative group/upload h-24">
              <input 
                type="file" 
                multiple 
                accept="image/*"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="h-full border-2 border-dashed border-white/10 rounded-2xl group-hover/upload:border-blue-500/50 transition-all flex items-center justify-center bg-white/[0.01] px-6">
                <div className="flex items-center gap-4">
                  <Camera className="w-6 h-6 text-blue-400" />
                  <p className="text-slate-300 font-black text-sm truncate max-w-[150px]">
                    {screenshots.length > 0 ? `تم اختيار ${screenshots.length} ملف` : 'اضغط للتحميل'}
                  </p>
                </div>
              </div>
            </div>
            
            <Button 
              size="lg"
              className="w-full h-16 text-lg font-black bg-blue-600 hover:bg-blue-500 shadow-blue-glow disabled:opacity-30 rounded-[1.25rem] transition-all" 
              onClick={handleSubmit}
              disabled={uploading || screenshots.length === 0}
            >
              {uploading ? (
                <div className="flex items-center gap-3">
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                  جاري الإرسال...
                </div>
              ) : "إرسال للمراجعة 🚀"}
            </Button>
          </div>
        </Card>
      </div>

      <Card className="p-16 rounded-[4rem] border border-white/5 text-center bg-gradient-to-br from-bg-primary via-white/[0.01] to-bg-primary relative overflow-hidden group">
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-blue-500/5 blur-[120px] rounded-full pointer-events-none group-hover:bg-blue-500/10 transition-colors" />
         <div className="relative z-10 space-y-8">
           <div className="w-20 h-20 bg-accent-gold/10 rounded-full flex items-center justify-center mx-auto text-accent-gold shadow-gold-glow animate-pulse">
              <Zap className="fluid-icon-lg" />
           </div>
           <p className="text-slate-400 font-bold text-xl md:text-2xl leading-relaxed max-w-5xl mx-auto px-6">
             نحن نقدر مجهودك في دعم المنصة. فريق المراجعة يعمل على مدار الساعة للتأكد من صحة النشر، وسيتم إضافة <span className="text-accent-gold font-black">10 عملات إضافية</span> فوراً بمجرد الموافقة على الطلب.
           </p>
         </div>
      </Card>
    </div>
  );
}


function GiftView({ profile, setActiveTab }: { profile: UserProfile | null, setActiveTab: (t: string) => void }) {
  const [subTab, setSubTab] = useState<'video' | 'share'>('video');

  return (
    <div className="space-y-16 pb-20 w-full max-w-7xl mx-auto">
      {/* Sub-tabs Navigation */}
      <div className="flex justify-center pt-8">
        <div className="inline-flex p-2 bg-white/5 backdrop-blur-2xl rounded-[1.5rem] border border-white/10 shadow-premium">
          <button
            onClick={() => setSubTab('video')}
            className={cn(
              "px-12 py-4 rounded-[1.25rem] text-[11px] font-black tracking-widest uppercase transition-all duration-500 flex items-center gap-3",
              subTab === 'video' ? "bg-accent-red text-white shadow-red-glow scale-105" : "text-slate-500 hover:text-slate-300"
            )}
          >
            <Youtube className="w-5 h-5" />
            هدية الفيديو
          </button>
          <button
            onClick={() => setSubTab('share')}
            className={cn(
              "px-12 py-4 rounded-[1.25rem] text-[11px] font-black tracking-widest uppercase transition-all duration-500 flex items-center gap-3",
              subTab === 'share' ? "bg-accent-red text-white shadow-red-glow scale-105" : "text-slate-500 hover:text-slate-300"
            )}
          >
            <Facebook className="w-5 h-5" />
            هدية النشر
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {subTab === 'video' ? (
          <motion.div
            key="video-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="space-y-20"
          >
            <section className="relative overflow-hidden rounded-[3rem] md:rounded-[5rem] bg-gradient-to-br from-red-950 via-bg-primary to-bg-primary p-10 md:p-24 lg:p-32 text-center border border-white/5 shadow-3xl group">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-accent-gold/5 rounded-full -mr-48 -mt-48 blur-[150px] animate-pulse" />
        <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-red-600/5 rounded-full -ml-48 -mb-48 blur-[150px]" />
        
        <div className="relative z-10 space-y-12">
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="inline-flex items-center gap-3 px-10 py-4 rounded-full bg-accent-gold/10 border border-accent-gold/20 text-accent-gold text-xs md:text-sm font-black uppercase tracking-[0.4em] mb-4 mx-auto shadow-gold-glow"
          >
            <Sparkles className="w-6 h-6" />
            فرصة حصرية للمبدعين
          </motion.div>

          <h1 className="fluid-text-6xl md:fluid-text-9xl font-display font-black tracking-tighter leading-none text-glow">
            هدية <br className="md:hidden" /> <span className="text-accent-gold">المليار</span> مشاهدة 🎥
          </h1>
          
          <p className="text-lg md:text-3xl text-slate-400 max-w-5xl mx-auto leading-relaxed font-medium">
             نحن ندعم القنوات الناشئة. سجل فيديو يشرح رحلتك مع <span className="text-white font-black underline decoration-red-500 decoration-8 underline-offset-8">ملخصات PRO</span> <br className="hidden md:block" /> واحصل فوراً على <span className="text-accent-gold font-black bg-white/5 px-6 py-2 rounded-2xl border border-white/5">20 كوينز مجانية</span> في محفظتك.
          </p>

          <div className="flex flex-col md:flex-row items-center justify-center gap-10">
            <Button 
              size="xl" 
              className="w-full md:w-auto px-20 h-24 text-2xl bg-accent-gold hover:bg-yellow-500 text-black font-black rounded-3xl shadow-[0_25px_60px_-15px_rgba(234,179,8,0.4)] group active:scale-95 transition-all"
              onClick={() => {
                const el = document.getElementById('steps');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              ابدأ الآن واربح الجائزة 🚀
            </Button>
            
            <div className="flex flex-col items-center md:items-start gap-4">
              <div className="flex -space-x-5">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="w-16 h-16 rounded-full border-4 border-bg-sidebar overflow-hidden shadow-2xl">
                    <img src={`https://picsum.photos/seed/gift-${i}/120/120`} alt="user" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em]">+1,200 صانع محتوى استفادوا من الهدية</p>
            </div>
          </div>
        </div>
      </section>

      {/* Why This Gift? */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <Card className="p-12 md:p-20 relative overflow-hidden group min-h-[450px] flex flex-col justify-center">
          <div className="absolute inset-0 bg-gradient-to-br from-red-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
          <div className="fluid-icon-lg bg-red-600/10 rounded-[2.5rem] flex items-center justify-center text-red-500 shadow-inner mb-10 group-hover:scale-110 transition-transform">
            <Lightbulb className="w-1/2 h-1/2" />
          </div>
          <div className="space-y-8 relative z-10">
            <h2 className="fluid-text-4xl md:fluid-text-6xl font-display font-black tracking-tighter leading-tight">لماذا هذه الهدية؟ ✨</h2>
            <p className="text-lg md:text-xl text-slate-400 leading-relaxed font-medium">
              نحن نؤمن بأن كل قصة نجاح تستحق أن تُروى. عندما تشارك تجربتك الحقيقية مع <span className="text-white">ملخصات PRO</span>، أنت تساهم في بناء مجتمع إبداعي أكبر. هدفنا هو تمكينك من إنتاج أول فيديوهاتك الاحترافية <span className="text-accent-gold">بشكل مجاني تماماً</span>.
            </p>
          </div>
          <div className="flex items-center gap-4 text-emerald-400 font-black text-xs md:text-sm uppercase tracking-[0.2em] pt-8 relative z-10">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
            <span>مراجعة فورية ومنح يدوي للمكافأة</span>
          </div>
        </Card>
        
        <div className="relative group overflow-hidden rounded-[4rem] border border-white/10 shadow-3xl aspect-[16/9] bg-black flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-t from-bg-primary via-transparent to-transparent z-10 opacity-60" />
          <div className="relative z-20 w-32 h-32 bg-red-600 rounded-full flex items-center justify-center shadow-red-glow animate-pulse group-hover:scale-110 transition-all duration-700 cursor-pointer">
            <Play className="w-14 h-14 text-white ml-2" />
          </div>
          <img 
            src="https://picsum.photos/seed/yt-demo/1920/1080" 
            className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:scale-110 group-hover:opacity-100 transition-all duration-[20s]" 
            alt="YouTube tutorial" 
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-x-0 bottom-0 p-12 z-20">
            <div className="flex items-center gap-6 bg-black/40 backdrop-blur-3xl border border-white/10 p-6 rounded-[2rem] w-fit shadow-2xl">
              <Youtube className="fluid-icon text-red-600" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">شاهد كيف تربح</p>
                <span className="text-base md:text-lg font-black text-white">مثال لشرح فيديو ناجح واحترافي</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Map Section */}
      <section id="steps" className="space-y-20 pt-10">
        <div className="text-center space-y-6">
          <h2 className="text-5xl md:text-7xl font-display font-black tracking-tight leading-tight">خارطة الطريق للجائزة 🗺️</h2>
          <p className="text-slate-500 text-xl font-medium max-w-2xl mx-auto italic">اتبع هذه الخطوات البسيطة وستجد الكوينز في حسابك قبل أن تنهي قهوتك.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
           <div className="absolute top-1/2 left-0 right-0 h-px bg-white/5 hidden md:block" />
           
           {[
             { step: '01', title: 'سجل شاشتك', desc: 'اشرح موقع ملخصات PRO بوضوح ووضّح كيف يسهل حياة صانع المحتوى.', icon: Rocket },
             { step: '02', title: 'انشر بقوة', desc: 'ارفع الفيديو على قناتك بجودة HD وضع رابط إحالتك في وصف الفيديو.', icon: Youtube },
             { step: '03', title: 'استلم عملاتك', desc: 'أرسل الرابط لفريق الدعم، وبعد المراجعة ستصلك الجائزة فوراً.', icon: Gift },
           ].map((item, i) => (
             <Card key={i} className="p-12 glass-3d border-white/5 relative group hover:border-accent-gold/30 transition-all duration-500 overflow-hidden">
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/[0.02] rounded-full blur-2xl group-hover:bg-accent-gold/5 transition-colors" />
                <div className="relative z-10 space-y-8">
                   <div className="flex items-center justify-between">
                     <span className="text-5xl font-black text-white/5 group-hover:text-accent-gold/10 transition-colors">{item.step}</span>
                     <item.icon className="w-10 h-10 text-slate-800 group-hover:text-accent-gold transition-colors" />
                   </div>
                   <div className="space-y-4">
                     <h3 className="text-2xl font-black">{item.title}</h3>
                     <p className="text-slate-500 font-medium leading-relaxed">{item.desc}</p>
                   </div>
                </div>
             </Card>
           ))}
        </div>

        {/* Requirements Table */}
        <Card className="p-12 border-white/10 bg-gradient-to-br from-bg-primary via-white/[0.01] to-bg-primary overflow-hidden relative rounded-[3rem]">
           <div className="absolute top-0 right-0 w-96 h-96 bg-accent-red/5 rounded-full blur-[100px] -mr-48 -mt-48" />
           <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-16">
              <div className="space-y-10">
                 <h3 className="text-3xl font-black flex items-center gap-4">
                    <ShieldCheck className="w-8 h-8 text-emerald-500" /> المعايير الفنية المطلوبة
                 </h3>
                 <div className="space-y-6">
                   {[
                     'القناة تحتوي على 500 مشترك حقيقي كحد أدنى',
                     'الفيديو بجودة سينمائية كاملة (1080p) مع صوت نقي',
                     'شرح كامل لجميع أقسام الموقع واستخدام نظام الطلبات',
                     'تضمين رابط إحالتك بشكل واضح في أول الوصف'
                   ].map((item, i) => (
                     <div key={i} className="flex gap-4 items-start group">
                        <div className="w-6 h-6 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0 mt-1 group-hover:scale-110 transition-transform">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <span className="text-slate-400 font-bold text-lg leading-snug">{item}</span>
                     </div>
                   ))}
                 </div>
              </div>
              
              <div className="p-12 rounded-[2.5rem] bg-white/[0.02] border border-white/5 flex flex-col items-center justify-center text-center space-y-8">
                 <div className="w-24 h-24 bg-accent-gold/10 rounded-full flex items-center justify-center text-accent-gold shadow-gold-glow animate-float">
                   <Gift className="w-12 h-12" />
                 </div>
                 <div className="space-y-4">
                   <h4 className="text-3xl font-black">الجائزة تنتظرك!</h4>
                   <p className="text-slate-500 text-lg font-medium">بمجرد التحقق من الشروط، سيتم إيداع الـ 20 عملة <br /> في رصيدك مباشرة دون أي تأخير.</p>
                 </div>
                 <Button 
                   size="lg" 
                   className="px-12 h-16 bg-white text-black font-black text-lg rounded-2xl hover:scale-105 transition-transform"
                   onClick={() => setActiveTab('support')}
                 >
                   تواصل مع الإدارة الآن
                 </Button>
              </div>
           </div>
        </Card>
      </section>

      {/* Final CTA */}
      <div className="text-center py-10 opacity-60 flex flex-col md:flex-row items-center justify-center gap-12 font-black uppercase tracking-[0.25em] text-[10px] text-slate-500">
        <div className="flex items-center gap-3">
           <Zap className="w-5 h-5 text-accent-gold" />
           <span>بونص حصري لمرة واحدة لكل مستخدم</span>
        </div>
        <div className="w-px h-8 bg-white/5 hidden md:block" />
        <div className="flex items-center gap-3">
           <ShieldCheck className="w-5 h-5 text-emerald-500" />
           <span>نظام مراجعة ذكي ومؤمن بالكامل</span>
        </div>
      </div>
    </motion.div>
  ) : (
    <motion.div
      key="share-content"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5 }}
      className="p-2"
    >
      <ShareGiftContent profile={profile} setActiveTab={setActiveTab} />
    </motion.div>
  )}
</AnimatePresence>
</div>
);
}

// --- Admin Components ---

const AdminLayout = ({ 
  children, 
  profile, 
  activeTab, 
  setActiveTab, 
  handleLogout,
  stats
}: { 
  children: React.ReactNode, 
  profile: UserProfile | null, 
  activeTab: string, 
  setActiveTab: (t: string) => void, 
  handleLogout: () => void,
  stats: any
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const AdminSidebarItem = ({ id, icon: Icon, label }: any) => (
    <div className="group relative px-2">
      <button
        onClick={() => {
          setActiveTab(id);
          setIsSidebarOpen(false);
        }}
        className={cn(
          "w-full flex items-center gap-4 px-4 py-4 rounded-2xl transition-all duration-300 relative overflow-hidden",
          activeTab === id 
            ? "text-white" 
            : "text-slate-400 hover:text-white hover:bg-white/[0.03]"
        )}
      >
        {activeTab === id && (
          <motion.div 
            layoutId="admin-active-pill"
            className="absolute inset-0 bg-accent-red shadow-red-glow z-0"
            transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
          />
        )}
        <Icon className={cn("w-6 h-6 relative z-10 transition-transform duration-300 group-hover:translate-x-1", activeTab === id ? "text-white" : "text-slate-500")} />
        <span className="font-black relative z-10 text-sm tracking-tight">{label}</span>
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg-primary overflow-hidden rtl" dir="rtl">
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 right-0 w-80 bg-bg-sidebar border-l border-white/5 flex flex-col z-50 transition-transform duration-500 lg:relative lg:translate-x-0 lg:border-r lg:border-l-0 lg:flex lg:w-80",
        isSidebarOpen ? "translate-x-0 shadow-2xl" : "translate-x-full"
      )}>
        <div className="p-10 space-y-12 flex-1 overflow-y-auto scrollbar-hide">
          <div className="flex items-center gap-4 px-4">
            <div className="w-14 h-14 rounded-2xl bg-accent-red flex items-center justify-center text-white shadow-red-glow rotate-3">
              <ShieldCheck className="w-8 h-8" strokeWidth={3} />
            </div>
            <div className="flex flex-col -gap-1">
              <span className="text-xl font-display font-black tracking-tight leading-none">لوحة <span className="text-red-500">الإدارة</span></span>
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mt-1">نظام التحكم الشامل</span>
            </div>
          </div>

          <nav className="space-y-10">
            <div>
              <p className="px-6 text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] mb-6">التحكم</p>
              <div className="space-y-2">
                <AdminSidebarItem id="admin-dashboard" icon={LayoutDashboard} label="نظرة عامة" />
                <AdminSidebarItem id="admin-orders" icon={Video} label="طلبات الفيديوهات" />
                <AdminSidebarItem id="admin-share-tasks" icon={Share2} label="مهام النشر" />
                <AdminSidebarItem id="admin-topups" icon={Wallet} label="طلبات الدفع" />
                <AdminSidebarItem id="admin-complaints" icon={MessageSquare} label="رسائل الدعم" />
                <AdminSidebarItem id="admin-users" icon={Users} label="المستخدمين" />
                <AdminSidebarItem id="admin-referrals" icon={Users} label="نظام الدعوات" />
              </div>
            </div>
            
            <div>
              <p className="px-6 text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] mb-6">أدوات</p>
              <div className="space-y-2">
                <AdminSidebarItem id="dashboard" icon={ExternalLink} label="عرض كمستخدم" />
              </div>
            </div>
          </nav>
        </div>

        <div className="mt-auto p-10 border-t border-white/5 space-y-6">
           <div className="px-6 space-y-4">
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-slate-500">
                 <span>ضغط السيرفر</span>
                 <span className="text-emerald-500">مستقر</span>
              </div>
              <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                 <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: "24%" }}
                    className="h-full bg-emerald-500 shadow-emerald-glow" 
                 />
              </div>
           </div>
          <Button variant="ghost" onClick={handleLogout} className="w-full justify-start text-slate-500 hover:text-accent-red hover:bg-accent-red/10 h-16 rounded-2xl group">
            <LogOut className="w-6 h-6 ml-4 group-hover:scale-110 transition-transform" /> <span className="font-black">خروج من النظام</span>
          </Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden h-24 bg-bg-sidebar border-b border-white/5 flex items-center justify-between px-10 z-30 shrink-0">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 rounded-2xl bg-accent-red flex items-center justify-center text-white shadow-red-glow">
                <ShieldCheck className="w-7 h-7" />
             </div>
             <div className="flex flex-col">
                <span className="font-display font-black text-xl tracking-tight leading-none text-white">إدارة <span className="text-red-500">PRO</span></span>
                <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">مركز القيادة</span>
             </div>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="w-14 h-14 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center text-white active:scale-90 transition-transform hover:bg-white/10"
          >
            <Menu className="w-7 h-7" />
          </button>
        </header>

        <main className="flex-1 p-6 md:p-12 lg:p-20 overflow-y-auto scrollbar-shimmer">
          <div className="max-w-7xl mx-auto w-full">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              key={activeTab}
            >
              {children}
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
};

const SidebarItemDummy = () => null; // Placeholder to remove the old SidebarItem if needed, but I'll just replace the whole block


function AdminDashboardView({ stats, users, orders, setActiveTab }: { stats: any, users: UserProfile[], orders: Order[], setActiveTab: (t: string) => void }) {
  const adminStats = [
    { label: 'المواطنون الرقميون', value: stats.users, icon: Users, accent: 'accent-red', iconColor: 'text-accent-red', description: 'إجمالي قاعدة المستخدمين', bg: 'bg-accent-red/5' },
    { label: 'سوق العمليات', value: stats.orders, icon: Video, accent: 'accent-gold', iconColor: 'text-accent-gold', description: 'طلبات الانتاج قيد المعالجة', bg: 'bg-accent-gold/5' },
    { label: 'التوريدات المعلقة', value: stats.pendingTopups, icon: Clock, accent: 'orange-500', iconColor: 'text-orange-500', description: 'انتظار تأكيد المدفوعات', bg: 'bg-orange-500/5' },
    { label: 'الناتج القومي المالي', value: stats.totalRevenue ? `$${stats.totalRevenue.toFixed(2)}` : '$0.00', icon: DollarSign, accent: 'accent-teal', iconColor: 'text-accent-teal', description: 'صافي الإيرادات التراكمية', bg: 'bg-accent-teal/5' },
  ];

  const secondaryStats = [
    { label: 'كفاءة التشغيل', value: '98.5%', icon: Activity },
    { label: 'رضا العملاء', value: '4.9/5', icon: Sparkles },
    { label: 'طلبات ناجحة', value: stats.completedOrders, icon: CheckCircle2 },
    { label: 'اتصال حي', value: stats.activeEmails, icon: Mail },
  ];

  return (
    <div className="space-y-16 pb-20 w-full max-w-7xl mx-auto">
      {/* Cinematic Command Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-12 rounded-[3.5rem] bg-gradient-to-br from-bg-sidebar via-bg-primary to-bg-sidebar p-10 md:p-16 lg:p-20 border border-white/5 shadow-3xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-red-600/5 rounded-full blur-[120px] -mr-48 -mt-48 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-accent-gold/5 rounded-full blur-[120px] -ml-48 -mb-48" />
        
        <div className="relative z-10 space-y-6 text-right">
          <motion.div 
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 text-red-500 font-black text-xs uppercase tracking-[0.5em] mb-4"
          >
            <ShieldCheck className="w-6 h-6" />
            مركز القيادة والسيطرة الشامل
          </motion.div>
          <h2 className="fluid-text-4xl md:fluid-text-6xl font-display font-black tracking-tighter leading-none text-white">
            نظام <span className="text-red-500 text-glow">PRO</span> للإدارة 🛠️
          </h2>
          <p className="text-lg md:text-xl text-slate-500 max-w-2xl font-medium leading-relaxed">
            راقب، تحكم، وطور. أنت الآن في قلب العمليات الحية للمنصة. جميع البيانات محدثة لحظياً.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap gap-6 justify-center">
          <Card className="p-8 glass shadow-emerald-950/20 border-emerald-500/10 min-w-[220px] text-center aspect-[4/3] flex flex-col items-center justify-center">
             <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 mx-auto mb-6 border border-emerald-500/20">
               <Globe className="w-7 h-7 animate-spin-slow" />
             </div>
             <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">حالة الشبكة</p>
             <p className="text-xl font-black text-emerald-400">عالمية / متصل</p>
          </Card>
          <Card className="p-8 glass shadow-red-950/20 border-red-500/10 min-w-[220px] text-center aspect-[4/3] flex flex-col items-center justify-center">
             <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 mx-auto mb-6 border border-red-500/20">
               <Zap className="w-7 h-7" />
             </div>
             <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">زمن الاستجابة</p>
             <p className="text-xl font-black text-white">45ms <span className="text-[10px] text-red-500 font-bold bg-white/5 px-2 py-0.5 rounded ml-2">EXCELLENT</span></p>
          </Card>
        </div>
      </div>

      {/* Main Grid Metrics */}
      <div className="responsive-grid">
        {adminStats.map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card accent={stat.accent} className={cn("aspect-[4/3] p-10 h-full relative overflow-hidden group border-white/5 flex flex-col justify-between", stat.bg)}>
              <div className="absolute -right-6 -top-6 w-32 h-32 bg-white/[0.02] rounded-full blur-3xl group-hover:bg-white/[0.06] transition-all duration-700" />
              <div className="flex items-center justify-between relative z-10">
                <div className={cn("w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center border border-white/5 shadow-inner", stat.iconColor)}>
                  <stat.icon className="w-8 h-8" strokeWidth={2.5} />
                </div>
                <div className="flex -space-x-3">
                   {[1,2,3,4].map(j => (
                     <div key={j} className="w-8 h-8 rounded-full border-4 border-bg-sidebar bg-slate-800 shadow-xl overflow-hidden">
                        <img src={`https://picsum.photos/seed/admin-${i}-${j}/50/50`} alt="avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                     </div>
                   ))}
                </div>
              </div>
              <div className="relative z-10 space-y-4">
                <div className="space-y-1">
                  <p className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em]">{stat.label}</p>
                  <p className={cn("fluid-text-4xl font-black tracking-tighter leading-none", stat.iconColor)}>
                    {stat.value}
                  </p>
                </div>
                <div className="pt-6 flex items-center justify-between border-t border-white/5">
                  <p className="text-[10px] text-slate-600 font-black uppercase tracking-widest">{stat.description}</p>
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
        <div className="xl:col-span-8 space-y-10">
           {/* Recent Activity Feed */}
           <Card className="p-10 md:p-14 space-y-10 border-white/5 overflow-hidden relative min-h-[600px]">
             <div className="absolute top-0 right-0 w-64 h-64 bg-accent-gold/5 rounded-full blur-[100px]" />
             <div className="flex items-center justify-between relative z-10">
                <h3 className="fluid-text-2xl font-black tracking-tight flex items-center gap-5 text-white">
                   المواطنون النشطون مؤخراً <Users className="w-8 h-8 text-accent-red" />
                </h3>
                <Button variant="ghost" className="text-xs text-slate-500 font-black hover:text-white uppercase tracking-widest" onClick={() => setActiveTab('admin-users')}>عرض التعداد السكاني الكامل</Button>
             </div>
             <div className="space-y-6 relative z-10">
               {users.slice(-6).reverse().map((u, i) => (
                 <motion.div 
                   key={i} 
                   initial={{ x: 20, opacity: 0 }}
                   animate={{ x: 0, opacity: 1 }}
                   transition={{ delay: i * 0.05 }}
                   className="flex items-center justify-between p-8 rounded-[2.5rem] bg-white/[0.01] border border-white/5 hover:border-white/20 hover:bg-white/[0.03] transition-all group/user"
                 >
                   <div className="flex items-center gap-8">
                     <div className="w-16 h-16 rounded-[1.25rem] bg-gradient-to-br from-red-600/20 to-red-900/40 border border-white/10 flex items-center justify-center text-white font-display font-black text-2xl shadow-[0_10px_30px_-5px_rgba(220,38,38,0.3)] group-hover/user:scale-110 group-hover/user:rotate-3 transition-all">
                       {u.username[0].toUpperCase()}
                     </div>
                     <div className="space-y-2">
                       <p className="text-xl font-black text-white group-hover/user:text-accent-red transition-colors">{u.username}</p>
                       <p className="text-[11px] text-slate-600 font-black uppercase tracking-widest flex items-center gap-3">
                         <Mail className="w-4 h-4" /> {u.email || 'HIDDEN@USER.COM'}
                       </p>
                     </div>
                   </div>
                   <div className="text-right space-y-2">
                     <p className="fluid-text-2xl font-black text-accent-gold group-hover/user:scale-110 transition-transform origin-right">{u.coins} <span className="text-[10px] uppercase font-black text-slate-500">Coins</span></p>
                     <p className="text-[10px] text-slate-700 font-black uppercase tracking-[0.2em]">{u.createdAt instanceof Timestamp ? new Date(u.createdAt.seconds * 1000).toLocaleDateString('ar-EG') : 'عضو مؤسس'}</p>
                   </div>
                 </motion.div>
               ))}
             </div>
           </Card>

           <Card className="p-10 md:p-14 space-y-10 border-white/5">
             <div className="flex items-center justify-between">
                <h3 className="fluid-text-2xl font-black tracking-tight flex items-center gap-5 text-white">
                  العمليات التشغيلية الحالية <Video className="w-8 h-8 text-accent-gold" />
                </h3>
                <Button variant="ghost" className="text-xs text-slate-500 font-black uppercase tracking-widest" onClick={() => setActiveTab('admin-orders')}>سجل المعاملات</Button>
             </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
               {orders.slice(-4).reverse().map((o, i) => (
                 <motion.div 
                    key={i}
                    whileHover={{ scale: 1.02 }}
                    className="flex flex-col p-8 rounded-[3rem] bg-white/[0.01] border border-white/5 space-y-6 hover:border-accent-gold/20 transition-all relative overflow-hidden group"
                 >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-accent-gold/5 rounded-full blur-3xl group-hover:bg-accent-gold/10 transition-colors" />
                    <div className="flex items-center justify-between relative z-10">
                      <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-slate-400 group-hover:text-accent-gold transition-colors shadow-inner">
                        <PlaySquare className="w-7 h-7" />
                      </div>
                      <Badge variant={o.status === 'completed' ? 'success' : 'warning'} className="rounded-full px-6 py-2">
                        {o.status === 'completed' ? 'تم التنفيذ' : 'تحت المراجعة'}
                      </Badge>
                    </div>
                    <div className="relative z-10 space-y-1">
                      <p className="text-xl font-black text-white line-clamp-1 group-hover:text-glow-sm">{o.name}</p>
                      <p className="text-[11px] text-slate-600 font-black uppercase tracking-widest">المعرف: {o.userId.slice(0, 12).toUpperCase()}...</p>
                    </div>
                 </motion.div>
               ))}
             </div>
           </Card>
        </div>

        <div className="xl:col-span-4 space-y-10">
           {/* Secondary Stats Sidebar */}
           <Card className="p-10 space-y-10 border-white/5">
             <h3 className="text-xl font-black uppercase tracking-widest text-slate-500">مؤشرات الأداء (KPIs)</h3>
             <div className="space-y-6">
                {secondaryStats.map((s, i) => (
                  <div key={i} className="flex items-center justify-between p-6 rounded-2xl bg-white/[0.01] border border-white/5 group hover:bg-white/[0.03] transition-all">
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-slate-400 group-hover:text-white transition-colors">
                        <s.icon className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-black text-slate-400 group-hover:text-slate-200 transition-colors">{s.label}</p>
                    </div>
                    <p className="text-xl font-black text-white">{s.value}</p>
                  </div>
                ))}
             </div>
           </Card>

           <Card className="p-12 md:p-14 bg-accent-red/5 border-red-500/10 space-y-10 relative overflow-hidden group rounded-[3.5rem]">
              <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 rounded-full blur-[100px] -mr-32 -mt-32" />
              <div className="relative z-10">
                 <div className="w-16 h-16 rounded-2xl bg-accent-red flex items-center justify-center text-white shadow-red-glow mb-8 group-hover:scale-110 transition-transform">
                    <AlertTriangle className="w-8 h-8" />
                 </div>
                 <h3 className="fluid-text-2xl font-black text-white mb-4">طلبات الطوارئ</h3>
                 <p className="text-slate-400 font-medium leading-relaxed mb-10">
                   هناك {stats.pendingTopups} طلب شحن رصيد يحتاج لموافقتك الفورية لضمان استمرارية الخدمة.
                 </p>
                 <Button className="w-full h-18 text-lg font-black bg-accent-red hover:bg-red-500 shadow-red-glow rounded-3xl" onClick={() => setActiveTab('admin-topups')}>
                    انتقل لغرفة المعالجة
                 </Button>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}

function AdminOrdersView({ orders, users, showModal }: { orders: Order[], users: UserProfile[], showModal: ShowModalFn }) {
  const [completionData, setCompletionData] = useState<{ [key: string]: { url: string, notes: string } }>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         (o.userEmail && o.userEmail.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = filterStatus === 'all' || o.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const updateStatus = async (id: string, status: string, downloadUrl?: string, adminNotes?: string) => {
    try {
      await updateDoc(doc(db, 'orders', id), { 
        status, 
        downloadUrl: downloadUrl || '', 
        adminNotes: adminNotes || '',
        updatedAt: serverTimestamp()
      });
      showModal({
        type: 'success',
        title: 'تم التحديث!',
        message: 'تم تحديث حالة الطلب وإرسال البيانات للمستخدم.'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'orders');
    }
  };

  const deleteOrder = async (id: string) => {
    showModal({
      type: 'confirm',
      title: 'حذف حتمي؟',
      message: 'هل أنت متأكد من رغبتك في حذف هذا الطلب نهائياً؟',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'orders', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, 'orders');
        }
      }
    });
  };

  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-4xl font-display font-black">إدارة الطلبات 🎬</h2>
          <p className="text-slate-400">مراجعة، تنفيذ، وإلغاء طلبات صناعة الفيديوهات.</p>
        </div>
        <div className="flex items-center gap-4 bg-white/5 p-2 rounded-2xl border border-white/5">
          <Search className="w-5 h-5 text-slate-500 ml-2" />
          <input 
            type="text" 
            placeholder="بحث بالاسم أو الإيميل..." 
            className="bg-transparent border-none focus:ring-0 text-sm w-64"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {['all', 'pending', 'in-progress', 'completed'].map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={cn(
              "px-6 py-2 rounded-xl text-xs font-black transition-all border",
              filterStatus === status 
                ? "bg-red-600 border-red-500 text-white shadow-lg" 
                : "bg-white/5 border-white/5 text-slate-400 hover:bg-white/10"
            )}
          >
            {status === 'all' ? 'الكل' : status === 'pending' ? 'قيد الانتظار' : status === 'in-progress' ? 'جاري التنفيذ' : 'مكتمل'}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {filteredOrders.map((order) => (
          <Card key={order.id} className="glass-3d p-8 relative group">
            <button 
              onClick={() => deleteOrder(order.id)}
              className="absolute top-4 left-4 p-2 text-slate-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Trash2 className="w-5 h-5" />
            </button>

            <div className="flex flex-col lg:flex-row justify-between gap-8">
              <div className="space-y-6 flex-1">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-red-500/10 rounded-[2rem] flex items-center justify-center text-red-500 shadow-xl shadow-red-950/20">
                    <Video className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h4 className="text-2xl font-black">{order.name}</h4>
                      <Badge variant={order.status === 'completed' ? 'success' : order.status === 'in-progress' ? 'warning' : 'default'}>
                        {order.status === 'completed' ? 'مكتمل' : order.status === 'in-progress' ? 'جاري التنفيذ' : 'قيد الانتظار'}
                      </Badge>
                    </div>
                    <p className="text-slate-400 font-bold text-sm">
                      {order.type === 'movie' ? 'فيلم سينمائي' : `مسلسل درامي - ${order.episode}`}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 p-6 bg-white/[0.02] rounded-3xl border border-white/5">
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">صاحب الطلب</p>
                    <p className="text-sm font-bold truncate text-white">
                      {users.find(u => u.uid === order.userId)?.username || order.userEmail || 'غير معروف'}
                    </p>
                    <p className="text-[10px] text-slate-600 truncate font-mono">{order.userId}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">اللغة واللهجة</p>
                    <p className="text-sm font-bold text-white">
                      {order.language === 'أخرى' ? order.customLanguage : order.language}
                    </p>
                    <p className="text-xs text-slate-400">{order.dialect}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">المدة والتكلفة</p>
                    <p className="text-sm font-bold text-white">{order.duration} دقيقة</p>
                    <p className="text-xs text-red-400 font-black">{order.cost} عملة</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">تاريخ الطلب</p>
                    <p className="text-sm font-bold text-white">
                      {order.createdAt?.toDate() ? order.createdAt.toDate().toLocaleDateString('ar-EG') : '-'}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {order.createdAt?.toDate() ? order.createdAt.toDate().toLocaleTimeString('ar-EG') : ''}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="lg:w-96 p-6 bg-white/[0.03] rounded-3xl border border-white/5 flex flex-col justify-center gap-4">
                {order.status === 'pending' && (
                  <Button className="w-full h-16 text-lg font-black bg-red-600 hover:bg-red-500 shadow-xl shadow-red-950/40" onClick={() => updateStatus(order.id, 'in-progress')}>
                    <Play className="w-6 h-6 ml-3" /> بدء التنفيذ الآن
                  </Button>
                )}
                
                {order.status === 'in-progress' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                      <p className="text-xs font-black text-white uppercase tracking-widest">إكمال وتسليم الطلب</p>
                    </div>
                    <input 
                      type="url" 
                      placeholder="رابط التحميل المباشر (Drive, Mega...)" 
                      className="w-full bg-slate-950 border border-white/10 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50 text-white"
                      value={completionData[order.id]?.url || ''}
                      onChange={(e) => setCompletionData(prev => ({ ...prev, [order.id]: { ...prev[order.id], url: e.target.value } }))}
                    />
                    <textarea 
                      placeholder="اكتب رسالة للمستخدم (اختياري)..." 
                      className="w-full bg-slate-950 border border-white/10 rounded-2xl px-5 py-4 text-sm h-24 resize-none focus:outline-none focus:ring-2 focus:ring-red-500/50 text-white"
                      value={completionData[order.id]?.notes || ''}
                      onChange={(e) => setCompletionData(prev => ({ ...prev, [order.id]: { ...prev[order.id], notes: e.target.value } }))}
                    />
                    <Button 
                      className="w-full h-14 bg-emerald-600 hover:bg-emerald-500 shadow-xl shadow-emerald-950/40 font-black"
                      onClick={() => {
                        const data = completionData[order.id];
                        if (!data?.url) {
                          showModal({
                            type: 'error',
                            title: 'بيانات ناقصة',
                            message: 'يرجى إضافة رابط التحميل أولاً'
                          });
                          return;
                        }
                        updateStatus(order.id, 'completed', data.url, data.notes);
                      }}
                    >
                      <CheckCircle2 className="w-5 h-5 ml-2" /> إرسال الملف النهائي
                    </Button>
                  </div>
                )}

                {order.status === 'completed' && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-4"
                  >
                    <div className="p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between text-[10px] text-emerald-400 font-black uppercase tracking-widest">
                        <span>تم التسليم</span>
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <a href={order.downloadUrl} target="_blank" rel="noreferrer" className="text-xs text-white hover:underline truncate block font-mono">
                        {order.downloadUrl}
                      </a>
                    </div>
                    {order.adminNotes && (
                      <div className="p-5 bg-white/5 border border-white/10 rounded-2xl">
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2">ملاحظاتك المرسلة:</p>
                        <p className="text-xs text-slate-300 italic">"{order.adminNotes}"</p>
                      </div>
                    )}
                    <Button variant="outline" className="w-full py-4 text-xs font-bold" onClick={() => updateStatus(order.id, 'in-progress', order.downloadUrl, order.adminNotes)}>
                      تعديل البيانات المرسلة
                    </Button>
                  </motion.div>
                )}
              </div>
            </div>
          </Card>
        ))}
        {filteredOrders.length === 0 && (
          <div className="text-center py-24 glass rounded-[3rem] border-dashed border-white/5 space-y-6">
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto">
              <Search className="w-10 h-10 text-slate-800" />
            </div>
            <p className="text-slate-500 font-black text-xl">لا توجد نتائج تطابق بحثك</p>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminTopUpsView({ topups, users, showModal }: { topups: TopUp[], users: UserProfile[], showModal: ShowModalFn }) {
  const handleAction = async (topup: TopUp, status: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'topups', topup.id), { status });
      
      if (status === 'approved') {
        const userRef = doc(db, 'users', topup.userId);
        const userDoc = await getDoc(userRef);
        if (userDoc.exists()) {
          const currentCoins = userDoc.data().coins || 0;
          await updateDoc(userRef, { coins: currentCoins + topup.coins });
        }
      }
      showModal({
        type: 'success',
        title: 'تمت العملية!',
        message: `تم ${status === 'approved' ? 'قبول' : 'رفض'} عملية الشحن بنجاح.`
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'topups');
    }
  };

  const deleteTopup = async (id: string) => {
    showModal({
      type: 'confirm',
      title: 'حذف السجل؟',
      message: 'سيتم حذف السجل فقط، لن يتم خصم العملات من المستخدم. هل تود الاستمرار؟',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'topups', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, 'topups');
        }
      }
    });
  }

  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col gap-2">
        <h2 className="text-4xl font-display font-black">إدارة عمليات الشحن 💳</h2>
        <p className="text-slate-400">مراجعة إيصالات الدفع وتفعيل أرصدة المستخدمين.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {topups.map((t) => {
          const u = users.find(user => user.uid === t.userId);
          return (
            <Card key={t.id} className="glass-3d p-6 relative group overflow-hidden">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 relative z-10">
                <div className="flex items-center gap-6">
                  <div className="relative group/img">
                    <a href={t.screenshotUrl} target="_blank" rel="noreferrer" className="block w-24 h-24 rounded-2xl overflow-hidden bg-white/5 border border-white/5 shadow-2xl transition-transform active:scale-95">
                      <img src={t.screenshotUrl} className="w-full h-full object-cover" alt="Receipt" referrerPolicy="no-referrer" />
                    </a>
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                      <Search className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <p className="text-3xl font-black text-white">+{t.coins} <span className="text-sm font-bold text-slate-500 uppercase">عملة</span></p>
                      <Badge variant={t.status === 'approved' ? 'success' : t.status === 'pending' ? 'warning' : 'error'}>
                        {t.status === 'approved' ? 'تم القبول' : t.status === 'pending' ? 'قيد المراجعة' : 'مرفوض'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                      <p className="text-sm font-bold text-slate-300">القيمة المالية: <span className="text-emerald-500">${t.amount}</span></p>
                      
                      {t.paymentMethod && (
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">طريقة الدفع</p>
                          <div className="flex items-center gap-1.5">
                            <span className={cn("text-xs font-black", t.paymentMethod === 'cash' ? "text-red-400" : "text-accent-gold")}>
                              {t.paymentMethod === 'cash' ? 'Vodafone Cash' : 'Binance Pay'}
                            </span>
                            {t.senderNumber && <span className="text-[10px] text-slate-400 font-mono">({t.senderNumber})</span>}
                          </div>
                        </div>
                      )}

                      <div className="space-y-0.5">
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">صاحب الطلب</p>
                        <p className="text-xs text-white font-black">{u?.username || 'غير معروف'}</p>
                        <p className="text-[10px] text-slate-600 font-mono">{t.userId}</p>
                      </div>
                      <p className="text-xs text-slate-500">التاريخ: {t.createdAt?.toDate() ? t.createdAt.toDate().toLocaleString('ar-EG') : '-'}</p>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  {t.status === 'pending' && (
                    <>
                      <Button 
                        className="bg-emerald-600 hover:bg-emerald-500 px-8 py-4 font-black rounded-2xl" 
                        onClick={() => handleAction(t, 'approved')}
                      >
                        <CheckCircle2 className="w-5 h-5 ml-2" /> قبول وتفعيل
                      </Button>
                      <Button 
                        variant="danger" 
                        className="px-8 py-4 font-black rounded-2xl"
                        onClick={() => handleAction(t, 'rejected')}
                      >
                        <X className="w-5 h-5 ml-2" /> رفض الطلب
                      </Button>
                    </>
                  )}
                  <button 
                    onClick={() => deleteTopup(t.id)}
                    className="p-3 text-slate-700 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className={cn(
                "absolute -left-10 -bottom-10 w-40 h-40 rounded-full blur-[80px] opacity-10 pointer-events-none",
                t.status === 'approved' ? 'bg-emerald-500' : t.status === 'pending' ? 'bg-amber-500' : 'bg-red-500'
              )} />
            </Card>
          );
        })}
        {topups.length === 0 && (
          <div className="text-center py-24 glass rounded-[3rem] border-dashed border-white/5">
            <Wallet className="w-20 h-20 text-slate-800 mx-auto mb-6 opacity-20" />
            <p className="text-slate-500 font-bold xl:text-xl">لا توجد سجلات شحن حالياً</p>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminComplaintsView({ complaints, users, showModal }: { complaints: Complaint[], users: UserProfile[], showModal: ShowModalFn }) {
  const [replyText, setReplyText] = useState<{ [key: string]: string }>({});

  const handleReply = async (complaintId: string) => {
    const reply = replyText[complaintId];
    if (!reply?.trim()) return;

    try {
      await updateDoc(doc(db, 'complaints', complaintId), {
        reply,
        status: 'closed'
      });
      setReplyText(prev => ({ ...prev, [complaintId]: '' }));
      showModal({
        type: 'success',
        title: 'تم الرد!',
        message: 'تم إرسال الرد للمستخدم بنجاح.'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'complaints');
    }
  };

  return (
    <div className="space-y-10 pb-20">
      <div className="space-y-2">
        <h2 className="text-4xl font-display font-black">إدارة رسائل الدعم 💬</h2>
        <p className="text-slate-400">التواصل المباشر مع العملاء وحل المشكلات التقنية.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {complaints.map((c) => {
          const u = users.find(user => user.uid === c.userId);
          return (
            <Card key={c.id} className="glass-3d p-8 space-y-6 relative group overflow-hidden">
               <div className="flex justify-between items-start relative z-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-500">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-black text-lg text-white">{u?.username || 'غير معروف'}</h4>
                    <p className="text-xs text-slate-500 font-bold">{u?.email || 'بدون إيميل'}</p>
                    <p className="text-[10px] text-slate-700 font-mono">{c.userId}</p>
                  </div>
                </div>
                <Badge variant={c.status === 'open' ? 'warning' : 'success'} className="px-4 py-1">
                  {c.status === 'open' ? 'قيد الانتظار' : 'تم الحل'}
                </Badge>
              </div>

              <div className="p-6 bg-white/[0.02] rounded-3xl border border-white/5 relative z-10 shadow-inner">
                <p className="text-slate-200 leading-relaxed font-medium">{c.message}</p>
                <div className="mt-4 flex justify-end">
                  <span className="text-[10px] text-slate-600 font-black uppercase tracking-widest flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {c.createdAt?.toDate().toLocaleString('ar-EG')}
                  </span>
                </div>
              </div>

              <div className="relative z-10">
                {c.status === 'open' ? (
                  <div className="flex flex-col gap-3">
                    <textarea
                      placeholder="اكتب ردك الاحترافي هنا..."
                      value={replyText[c.id] || ''}
                      onChange={(e) => setReplyText(prev => ({ ...prev, [c.id]: e.target.value }))}
                      className="w-full bg-slate-950 border border-white/10 rounded-2xl px-6 py-4 text-sm min-h-[120px] focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-white resize-none"
                    />
                    <Button 
                      className="self-end px-12 h-14 bg-indigo-600 hover:bg-indigo-500 font-black rounded-2xl shadow-xl shadow-indigo-950/40 translate-y-0 active:scale-95 transition-all"
                      onClick={() => handleReply(c.id)}
                    >
                      إرسال الرد <Send className="w-5 h-5 mr-2" />
                    </Button>
                  </div>
                ) : (
                  <div className="p-6 rounded-3xl bg-emerald-500/5 border border-emerald-500/10 group-hover:bg-emerald-500/10 transition-colors">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      <p className="text-xs font-black text-emerald-400 uppercase tracking-widest">رد الإدارة:</p>
                    </div>
                    <p className="text-slate-300 font-medium leading-relaxed">{c.reply}</p>
                  </div>
                )}
              </div>
              
              {/* Decorative Accent */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-[100px] -mr-32 -mt-32 pointer-events-none" />
            </Card>
          );
        })}
        {complaints.length === 0 && (
          <div className="text-center py-24 glass rounded-[3rem] border-dashed border-white/5 space-y-4">
            <MessageSquare className="w-20 h-20 text-slate-800 mx-auto opacity-20" />
            <p className="text-slate-500 font-black xl:text-xl">لا توجد رسائل دعم حالياً</p>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminReferralsView({ referrals, users, showModal }: { referrals: any[], users: UserProfile[], showModal: ShowModalFn }) {
  const handleApprove = async (referral: any) => {
    try {
      const inviter = users.find(u => u.referralCode === referral.referralCode);
      if (!inviter) {
        showModal({
          type: 'error',
          title: 'خطأ',
          message: 'لم يتم العثور على صاحب كود الدعوة'
        });
        return;
      }

      await updateDoc(doc(db, 'users', inviter.uid), {
        coins: (inviter.coins || 0) + 10,
        invitedCount: (inviter.invitedCount || 0) + 1
      });

      const newUser = users.find(u => u.uid === referral.newUserUid);
      if (newUser) {
        await updateDoc(doc(db, 'users', newUser.uid), {
          coins: (newUser.coins || 0) + 5
        });
      }

      await updateDoc(doc(db, 'referrals', referral.id), {
        status: 'approved',
        approvedAt: serverTimestamp()
      });

      showModal({
        type: 'success',
        title: 'تمت الموافقة!',
        message: 'تمت الموافقة وتوزيع المكافآت بنجاح!'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'referrals');
    }
  };

  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col gap-2">
        <h2 className="text-4xl font-display font-black">إدارة نظام الدعوات 🤝</h2>
        <p className="text-slate-400">مراجعة طلبات الانضمام والموافقة على المكافآت الترحيبية.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {referrals.map((r) => {
          const inviter = users.find(u => u.referralCode === r.referralCode);
          return (
            <Card key={r.id} className="glass-3d p-8 relative overflow-hidden group">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 relative z-10">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-500 border border-red-500/20 shadow-lg shadow-red-900/20">
                    <UserPlus className="w-8 h-8" />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <h4 className="text-2xl font-black text-white">{r.newUserName}</h4>
                      <Badge variant={r.status === 'approved' ? 'success' : 'warning'}>
                        {r.status === 'approved' ? 'تمت الموافقة' : 'قيد المراجعة'}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-1">
                      <div className="space-y-0.5">
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">صاحب الدعوة</p>
                        <p className="text-sm text-emerald-400 font-black">{inviter?.username || 'غير معروف'}</p>
                        <p className="text-[10px] text-slate-600 font-mono">{inviter?.email}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">كود الدعوة</p>
                        <p className="text-sm text-red-400 font-mono font-bold">{r.referralCode}</p>
                        <p className="text-[10px] text-slate-600">بتاريخ: {new Date(r.createdAt?.toDate()).toLocaleString('ar-EG')}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {r.status === 'pending' && (
                    <Button 
                      onClick={() => handleApprove(r)} 
                      className="bg-emerald-600 hover:bg-emerald-500 px-10 py-5 text-lg font-black rounded-2xl shadow-xl shadow-emerald-950/40"
                    >
                      <CheckCircle2 className="w-6 h-6 ml-2" /> موافقة ومنح رصيد
                    </Button>
                  )}
                </div>
              </div>
              <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-[100px] -mr-24 -mt-24 pointer-events-none" />
            </Card>
          );
        })}
        {referrals.length === 0 && (
          <div className="text-center py-24 glass rounded-[3rem] border-dashed border-white/5">
            <Users className="w-20 h-20 text-slate-800 mx-auto mb-6 opacity-20" />
            <p className="text-slate-500 font-bold xl:text-xl">لا توجد طلبات انضمام حالياً</p>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminShareTasksView({ shareTasks, users, showModal }: { shareTasks: ShareTask[], users: UserProfile[], showModal: ShowModalFn }) {
  const handleApprove = async (task: ShareTask) => {
    try {
      const userToUpdate = users.find(u => u.uid === task.userId);
      if (!userToUpdate) return;

      await updateDoc(doc(db, 'users', userToUpdate.uid), {
        coins: (userToUpdate.coins || 0) + (task.rewardCoins || 10)
      });

      await updateDoc(doc(db, 'shareTasks', task.id), {
        status: 'approved',
        approvedAt: serverTimestamp()
      });

      showModal({
        type: 'success',
        title: 'تمت الموافقة!',
        message: 'تمت إضافة 10 كوينز بنجاح!'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'shareTasks');
    }
  };

  const handleReject = async (task: ShareTask) => {
    try {
      await updateDoc(doc(db, 'shareTasks', task.id), {
        status: 'rejected',
        rejectedAt: serverTimestamp()
      });
      showModal({
        type: 'success',
        title: 'تم الرفض',
        message: 'تم رفض طلب النشر.'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'shareTasks');
    }
  };

  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col gap-2">
        <h2 className="text-4xl font-display font-black">إدارة مهام النشر 🚀</h2>
        <p className="text-slate-400">راجع السكرينات وتأكد من صحة النشر قبل الموافقة.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {shareTasks.map((task) => {
          const taskUser = users.find(u => u.uid === task.userId);
          return (
            <Card key={task.id} className="glass-3d p-8 relative overflow-hidden group">
              <div className="flex flex-col lg:flex-row justify-between gap-8 relative z-10">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400 border border-blue-500/20 shadow-lg shadow-blue-900/20">
                    <Share2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <h4 className="text-2xl font-black text-white">{taskUser?.username || 'مستخدم غير معروف'}</h4>
                      <Badge variant={task.status === 'approved' ? 'success' : task.status === 'rejected' ? 'danger' : 'warning'}>
                        {task.status === 'approved' ? 'تمت الموافقة' : task.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-slate-400 font-bold">{task.userEmail}</p>
                      <p className="text-xs text-slate-600 font-mono">بتاريخ: {new Date(task.createdAt?.toDate()).toLocaleString('ar-EG')}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-4 bg-white/[0.02] p-6 rounded-3xl border border-white/5">
                  <div className="flex items-center justify-between gap-8">
                    <p className="text-sm font-black text-accent-gold uppercase tracking-widest">عدد السكرينات: {task.screenshotUrls.length}</p>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="text-[10px] h-8 px-4 rounded-xl"
                      onClick={() => window.open(task.screenshotUrls[0], '_blank')}
                    >
                      فتح الصور <ExternalLink className="w-3 h-3 mr-2" />
                    </Button>
                  </div>
                  <div className="flex gap-3 overflow-x-auto max-w-[400px] pb-2 custom-scrollbar">
                    {task.screenshotUrls.slice(0, 8).map((url, i) => (
                      <div key={i} className="w-14 h-14 rounded-xl bg-white/5 overflow-hidden flex-shrink-0 border border-white/10 group-hover:border-blue-500/30 transition-colors">
                        <img src={url} className="w-full h-full object-cover" alt="screenshot" referrerPolicy="no-referrer" />
                      </div>
                    ))}
                    {task.screenshotUrls.length > 8 && (
                       <div className="w-14 h-14 rounded-xl bg-blue-500/10 flex items-center justify-center text-xs font-black text-blue-400 border border-blue-500/20">
                         +{task.screenshotUrls.length - 8}
                       </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {task.status === 'pending' && (
                    <>
                      <Button 
                        onClick={() => handleReject(task)} 
                        variant="danger"
                        className="rounded-2xl h-14 px-8 font-black"
                      >
                        رفض الطلب
                      </Button>
                      <Button 
                        onClick={() => handleApprove(task)} 
                        className="bg-emerald-600 hover:bg-emerald-500 rounded-2xl h-14 px-10 font-black shadow-xl shadow-emerald-950/40"
                      >
                        <CheckCircle2 className="w-6 h-6 ml-2" /> موافقة ومنح رصيد
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-[100px] -mr-24 -mt-24 pointer-events-none" />
            </Card>
          );
        })}
        {shareTasks.length === 0 && (
          <div className="text-center py-24 glass rounded-[3rem] border-dashed border-white/5 opacity-30">
            <Share2 className="w-20 h-20 text-slate-800 mx-auto mb-6" />
            <p className="text-slate-500 font-bold xl:text-xl">لا توجد مهام حالياً</p>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminUsersView({ users, showModal }: { users: UserProfile[], showModal: ShowModalFn }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditingBalance, setIsEditingBalance] = useState<string | null>(null);
  const [newBalance, setNewBalance] = useState<number>(0);

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.uid.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const updateCoins = async (uid: string, totalAmount: number) => {
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { coins: totalAmount });
      setIsEditingBalance(null);
      showModal({
        type: 'success',
        title: 'تم التحديث!',
        message: 'تم تحديث رصيد المستخدم بنجاح.'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'users');
    }
  };

  const deleteUser = async (uid: string) => {
    if (uid === auth.currentUser?.uid) {
      showModal({
        type: 'error',
        title: 'خطأ في العملية',
        message: 'لا يمكنك حذف حسابك الخاص من هنا.'
      });
      return;
    }
    showModal({
      type: 'confirm',
      title: 'حذف مستخدم؟',
      message: 'هل أنت متأكد من رغبتك في حذف بيانات هذا المستخدم؟ (لن يتم حذف حسابه من قاعدة بيانات Auth)',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'users', uid));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, 'users');
        }
      }
    });
  };

  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-4xl font-display font-black">إدارة المستخدمين 👥</h2>
          <p className="text-slate-400">التحكم في صلاحيات المستخدمين، الأرصدة، والبيانات.</p>
        </div>
        <div className="flex items-center gap-4 bg-white/5 p-2 rounded-2xl border border-white/5">
          <Search className="w-5 h-5 text-slate-500 ml-2" />
          <input 
            type="text" 
            placeholder="بحث بالاسم، الإيميل أو ID..." 
            className="bg-transparent border-none focus:ring-0 text-sm w-64 text-white placeholder:text-slate-700"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {filteredUsers.map((u) => (
          <Card key={u.uid} className="glass-3d p-8 group relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
              <div className="flex items-center gap-6 flex-1">
                <div className="w-20 h-20 rounded-[2rem] bg-white/5 border border-white/5 flex items-center justify-center font-black text-3xl text-slate-400 shadow-xl">
                  {u.username[0]}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <h4 className="text-2xl font-black text-white">{u.username}</h4>
                    {u.role === 'admin' && <Badge variant="warning" className="px-3 py-1">مسؤول النظام</Badge>}
                  </div>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm text-slate-400 font-bold flex items-center gap-2">
                      <Mail className="w-4 h-4" /> {u.email}
                    </p>
                    <p className="text-[10px] text-slate-600 font-mono tracking-tighter">UID: {u.uid}</p>
                    <div className="flex items-center gap-4 mt-2">
                      <div className="flex items-center gap-1 text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                        <UserPlus className="w-3 h-3" /> دعوات: {u.invitedCount || 0}
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                        <Gift className="w-3 h-3" /> كود: {u.referralCode}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col md:flex-row items-center gap-10">
                <div className="text-center md:text-right">
                  <p className="text-[10px] text-slate-600 uppercase font-black tracking-widest mb-1">الرصيد المتاح</p>
                  <div className="flex items-center gap-4 justify-center md:justify-end">
                    {isEditingBalance === u.uid ? (
                      <div className="flex items-center gap-2">
                        <input 
                          type="number" 
                          value={newBalance}
                          onChange={(e) => setNewBalance(parseInt(e.target.value))}
                          className="w-24 bg-white/10 border border-white/10 rounded-lg px-2 py-1 text-white text-center font-black"
                        />
                        <button onClick={() => updateCoins(u.uid, newBalance)} className="bg-emerald-600 p-2 rounded-lg"><CheckCircle2 className="w-4 h-4" /></button>
                        <button onClick={() => setIsEditingBalance(null)} className="bg-red-600 p-2 rounded-lg"><X className="w-4 h-4" /></button>
                      </div>
                    ) : (
                      <>
                        <p className="text-4xl font-black text-glow-gold text-accent-gold">{u.coins}</p>
                        <button 
                          onClick={() => {
                            setIsEditingBalance(u.uid);
                            setNewBalance(u.coins);
                          }}
                          className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-slate-500 transition-colors"
                        >
                          <Settings className="w-5 h-5 text-slate-400" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button 
                    variant="danger"
                    size="icon"
                    onClick={() => deleteUser(u.uid)}
                    className="w-14 h-14 rounded-2xl bg-white/5 border border-white/5 hover:bg-black group-hover:bg-red-950/20 group-hover:border-red-500/20 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-6 h-6 text-slate-700 group-hover:text-red-500" />
                  </Button>
                </div>
              </div>
            </div>
            {/* Background Hint */}
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-accent-gold/5 rounded-full blur-[80px] pointer-events-none" />
          </Card>
        ))}
        {filteredUsers.length === 0 && (
          <div className="text-center py-24 glass-3d rounded-[3rem] border-dashed border-white/5">
            <Search className="w-20 h-20 text-slate-900 mx-auto mb-4 opacity-10" />
            <p className="text-slate-500 font-bold">لا يوجد نتائج لبحثك</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ArabicProfitBoostView() {
  const tiers = [
    {
      name: "الباقة الفضية (عربي)",
      price: "60",
      desc: "بداية قوية لزيادة مشاهدات قناتك العربية وتنشيط الأرباح.",
      features: ["30 فيديو عربي شهرياً", "اختيار محتوى تريند عربي", "جودة 1080p", "دعم فني سريع"],
      color: "from-slate-400/20 to-transparent",
      borderColor: "border-slate-400/30",
      buttonColor: "bg-slate-600 hover:bg-slate-500"
    },
    {
      name: "الباقة الذهبية (عربي)",
      price: "120",
      desc: "للسيطرة على المحتوى العربي والوصول لجمهور أوسع في الخليج والوطن العربي.",
      features: ["30 فيديو عالي الجودة", "استهداف دول الخليج (High CPM)", "بحث معمق في التريندات العربية", "جودة 4K", "أولوية في التنفيذ"],
      popular: true,
      color: "from-yellow-500/20 to-transparent",
      borderColor: "border-yellow-500/30",
      buttonColor: "bg-yellow-600 hover:bg-yellow-500"
    },
    {
      name: "الباقة الماسية (عربي)",
      price: "200",
      desc: "الخيار الأفضل للمشاهير والقنوات الكبيرة لضمان تصدر نتائج البحث.",
      features: ["30 فيديو احترافي جداً", "محتوى حصري ومبتكر", "مدير حساب خاص", "تحليل أداء وتطوير القناة", "دعم VIP على مدار الساعة"],
      color: "from-blue-500/20 to-transparent",
      borderColor: "border-blue-500/30",
      buttonColor: "bg-blue-600 hover:bg-blue-500"
    }
  ];

  return (
    <div className="space-y-12 pb-20">
      <div className="text-center max-w-4xl mx-auto space-y-6">
        <motion.div 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-black uppercase tracking-widest mb-4"
        >
          <Globe className="w-5 h-5" /> محتوى عربي فيروسي
        </motion.div>
        <h2 className="text-5xl md:text-7xl font-display font-black tracking-tight leading-tight">
          ضاعف أرباح قناتك <span className="text-emerald-400">العربية!</span> 🇸🇦
        </h2>
        <p className="text-slate-400 text-xl md:text-2xl leading-relaxed">
          نحن نصنع لك <span className="text-white font-bold">محتوى عربي جذاب</span> يستهدف الجمهور من المحيط إلى الخليج، مع التركيز على المواضيع التي تحقق أعلى تفاعل ومشاهدات.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {tiers.map((tier, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="relative"
          >
            {tier.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 bg-yellow-500 text-black text-[10px] font-black px-4 py-1 rounded-full uppercase tracking-widest shadow-xl shadow-yellow-500/20">
                الأكثر طلباً
              </div>
            )}
            <Card className={cn(
              "h-full flex flex-col p-8 border-2 transition-all duration-500 hover:scale-[1.05] hover:shadow-2xl",
              tier.borderColor,
              tier.popular ? "bg-white/[0.07]" : "bg-white/[0.03]"
            )}>
              <div className="mb-8">
                <h3 className="text-2xl font-black mb-2">{tier.name}</h3>
                <p className="text-sm text-slate-500 mb-6 leading-relaxed">{tier.desc}</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-black text-white">${tier.price}</span>
                  <span className="text-slate-500 font-bold">/ شهرياً</span>
                </div>
              </div>

              <ul className="space-y-4 mb-10 flex-1">
                {tier.features.map((feat, j) => (
                  <li key={j} className="flex items-center gap-3 text-sm text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <Button className={cn("w-full py-7 text-xl font-black rounded-2xl shadow-lg", tier.buttonColor)}>
                اشترك الآن
              </Button>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="p-10 rounded-[2.5rem] bg-white/[0.02] border border-white/5 text-center space-y-6">
        <h3 className="text-2xl font-black">لماذا تختار الباقة العربية؟</h3>
        <p className="text-slate-400 max-w-2xl mx-auto leading-relaxed">
          نحن نفهم الذوق العربي والتريندات المحلية بعمق. من خلال هذه الباقة، نضمن لك محتوى يتفاعل معه الجمهور العربي بشكل كبير، مما يزيد من ولاء المشتركين ويرفع أرباح القناة من خلال المشاهدات القادمة من دول الخليج ذات العائد المرتفع.
        </p>
      </div>
    </div>
  );
}

function ProfitMultiplicationView() {
  const tiers = [
    {
      name: "باقة النمو الأجنبي (Foreign Growth)",
      price: "150",
      desc: "استهدف جمهوراً أجنبياً بميزانية محدودة وابدأ في جني أرباح بالدولار.",
      features: ["30 فيديو أجنبي شهرياً", "استهداف (إيطاليا وبعض دول أوروبا)", "محتوى فيروسي بلغات أجنبية", "جودة 1080p", "دعم فني سريع"],
      color: "from-blue-500/20 to-transparent",
      borderColor: "border-blue-500/30",
      buttonColor: "bg-blue-600 hover:bg-blue-500"
    },
    {
      name: "باقة الاحتراف العالمي (Global Pro)",
      price: "250",
      desc: "توسع في استهداف أقوى الأسواق العالمية لزيادة أرباحك بشكل ملحوظ.",
      features: ["30 فيديو عالي الجودة", "استهداف (أمريكا، أستراليا، وأوروبا)", "بحث معمق في التريندات العالمية", "جودة 4K", "أولوية في التنفيذ"],
      popular: true,
      color: "from-purple-500/20 to-transparent",
      borderColor: "border-purple-500/30",
      buttonColor: "bg-purple-600 hover:bg-purple-500"
    },
    {
      name: "باقة السيطرة القصوى (Ultimate Elite)",
      price: "450",
      desc: "الخيار الأقوى للسيطرة على السوق العالمي وتحقيق أعلى عائد مادي ممكن.",
      features: ["30 فيديو سينمائي احترافي", "استهداف شامل (أمريكا، أستراليا، إيطاليا، وكل أوروبا)", "محتوى حصري بأعلى جودة عالمية", "مدير حساب خاص", "تحليل أداء أسبوعي دقيق"],
      color: "from-yellow-500/20 to-transparent",
      borderColor: "border-yellow-500/30",
      buttonColor: "bg-yellow-600 hover:bg-yellow-500"
    }
  ];

  return (
    <div className="space-y-12 pb-20">
      <div className="text-center max-w-4xl mx-auto space-y-6">
        <motion.div 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-sm font-black uppercase tracking-widest mb-4"
        >
          <ShieldCheck className="w-5 h-5" /> محتوى أجنبي عالي الربحية
        </motion.div>
        <h2 className="text-5xl md:text-7xl font-display font-black tracking-tight leading-tight">
          استهدف الجمهور الأجنبي <span className="text-yellow-500">وضاعف أرباحك!</span> 🌍
        </h2>
        <p className="text-slate-400 text-xl md:text-2xl leading-relaxed">
          نحن نصنع لك <span className="text-white font-bold">محتوى أجنبي احترافي</span> يستهدف المشاهدين في أمريكا وأوروبا، حيث يصل سعر الألف مشاهدة (CPM) إلى أضعاف المحتوى العربي.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {tiers.map((tier, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="relative"
          >
            {tier.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 bg-purple-500 text-white text-[10px] font-black px-4 py-1 rounded-full uppercase tracking-widest shadow-xl shadow-purple-500/20">
                الأكثر تميزاً
              </div>
            )}
            <Card className={cn(
              "h-full flex flex-col p-8 border-2 transition-all duration-500 hover:scale-[1.05] hover:shadow-2xl",
              tier.borderColor,
              tier.popular ? "bg-white/[0.07]" : "bg-white/[0.03]"
            )}>
              <div className="mb-8">
                <h3 className="text-2xl font-black mb-2">{tier.name}</h3>
                <p className="text-sm text-slate-500 mb-6 leading-relaxed">{tier.desc}</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-black text-white">${tier.price}</span>
                  <span className="text-slate-500 font-bold">/ شهرياً</span>
                </div>
              </div>

              <ul className="space-y-4 mb-10 flex-1">
                {tier.features.map((feat, j) => (
                  <li key={j} className="flex items-center gap-3 text-sm text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-yellow-500 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <Button className={cn("w-full py-7 text-xl font-black rounded-2xl shadow-lg", tier.buttonColor)}>
                اشترك وضاعف أرباحك
              </Button>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="p-8 space-y-6 bg-white/[0.02]">
          <h3 className="text-2xl font-black flex items-center gap-3">
            <TrendingUp className="w-6 h-6 text-emerald-400" /> كيف تعمل الخدمة؟
          </h3>
          <div className="space-y-4 text-slate-400 leading-relaxed">
            <p>1. نقوم بتحليل قناتك والنيتش الخاص بك بعمق.</p>
            <p>2. نختار لك 30 موضوعاً فيروسياً (Viral) يضمن جذب ملايين المشاهدات.</p>
            <p>3. نرسل لك الفيديوهات جاهزة للرفع يومياً لمدة شهر كامل.</p>
            <p>4. أنت ترفع الفيديوهات على قناتك وتراقب نمو الأرباح والمشاهدات.</p>
            <p className="text-white font-bold italic">"نحن نصنع المحتوى، وأنت تحصد النتائج. لا نحتاج للدخول إلى قناتك أو إدارتها."</p>
          </div>
        </Card>

        <Card className="p-8 space-y-6 bg-white/[0.02] border-dashed border-white/10">
          <h3 className="text-2xl font-black flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-blue-400" /> لماذا هذه الخدمة حصرية؟
          </h3>
          <p className="text-slate-400 leading-relaxed">
            هذه الخدمة مصممة خصيصاً لأصحاب القنوات الذين حققوا شروط الربح بالفعل ويريدون الانتقال إلى المستوى التالي. نحن نضع خبرة 15 عاماً في خوارزميات يوتيوب بين يديك لضمان أن كل فيديو نرسله لك لديه فرصة حقيقية للانتشار العالمي (Go Viral).
          </p>
          <div className="flex items-center gap-4 p-4 bg-blue-500/10 rounded-2xl border border-blue-500/20">
            <AlertCircle className="w-6 h-6 text-blue-400 shrink-0" />
            <p className="text-xs text-blue-200 font-medium">نحن نضمن توافق المحتوى 100% مع سياسات يوتيوب لضمان أمان قناتك وأرباحك.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Challenge30DaysView() {
  return (
    <div className="space-y-12 pb-20">
      <div className="text-center max-w-4xl mx-auto space-y-6">
        <motion.div 
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-black uppercase tracking-widest mb-4"
        >
          <DollarSign className="w-5 h-5" /> طريقك نحو الحرية المالية
        </motion.div>
        <h2 className="text-5xl md:text-7xl font-display font-black tracking-tight leading-tight">
          هل تريد <span className="text-emerald-400">تحقيق شروط الربح</span> من يوتيوب في 30 يوماً؟ 💰
        </h2>
        <p className="text-slate-400 text-xl md:text-2xl leading-relaxed">
          نحن لا نصنع فيديوهات فقط، نحن نبني لك <span className="text-white font-bold">مشروعاً استثمارياً ناجحاً</span>. دعنا نحول قناتك إلى مصدر دخل سلبي مستمر من خلال خبرتنا العميقة.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <Card className="p-8 md:p-12 space-y-8 bg-gradient-to-br from-emerald-500/10 to-transparent border-emerald-500/20">
          <div className="space-y-4">
            <h3 className="text-3xl font-black">كيف سنساعدك على الربح؟</h3>
            <p className="text-slate-400">خطة عمل متكاملة تضمن لك دخول برنامج شركاء يوتيوب وتفعيل الإعلانات:</p>
          </div>
          
          <ul className="space-y-6">
            {[
              { title: "30 فيديو مهيأ للربح", desc: "فيديوهات حصرية 100% متوافقة مع سياسات تحقيق الربح في يوتيوب." },
              { title: "استراتيجية المحتوى المربح", desc: "نختار لك النيتش (التخصص) الأعلى في سعر الإعلانات (CPM) لزيادة أرباحك." },
              { title: "خبرة 15 عاماً في الخوارزميات", desc: "نطبق أسرارنا الخاصة لزيادة وقت المشاهدة (Watch Time) وتفعيل الربح سريعاً." },
              { title: "إدارة شاملة للمحتوى", desc: "نحن نتولى البحث والتحليل واختيار المواضيع الأكثر طلباً في السوق العالمي." }
            ].map((item, i) => (
              <li key={i} className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-lg">{item.title}</h4>
                  <p className="text-sm text-slate-400">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-8">
          <Card className="p-8 text-center space-y-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4">
              <TrendingUp className="w-8 h-8 text-emerald-400 animate-bounce" />
            </div>
            <div className="space-y-2">
              <p className="text-slate-500 font-bold uppercase tracking-widest">استثمر 100$ لتحقق الآلاف</p>
              <div className="flex items-center justify-center gap-2">
                <span className="text-7xl font-black text-white">$100</span>
                <span className="text-xl text-slate-500 line-through">$300</span>
              </div>
              <p className="text-emerald-400 font-black">ابدأ مشروعك التجاري الآن!</p>
            </div>
            
            <Button className="w-full py-8 text-2xl font-black bg-emerald-600 hover:bg-emerald-500 shadow-2xl shadow-emerald-500/20 rounded-3xl group-hover:scale-[1.02] transition-transform">
              ابدأ جني الأرباح الآن
            </Button>
            
            <p className="text-xs text-slate-500">
              * نضمن لك محتوى أصلياً تماماً يقبله يوتيوب في برنامج تحقيق الربح.
            </p>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-6 rounded-3xl bg-white/5 border border-white/10 text-center space-y-2">
              <DollarSign className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-sm font-bold">دخل مستمر</p>
            </div>
            <div className="p-6 rounded-3xl bg-white/5 border border-white/10 text-center space-y-2">
              <ShieldCheck className="w-8 h-8 text-blue-400 mx-auto" />
              <p className="text-sm font-bold">أمان تام</p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-10 rounded-[2.5rem] bg-white/[0.02] border border-white/5 text-center space-y-6">
        <h3 className="text-2xl font-black">لماذا نضمن لك الربح؟</h3>
        <p className="text-slate-400 max-w-2xl mx-auto leading-relaxed">
          تحقيق الربح من يوتيوب ليس ضربة حظ، بل هو علم وفن. بفضل خبرتنا التي تتجاوز الـ 15 عاماً، نحن نعرف كيف نصنع محتوى "يعشقه" يوتيوب ويدفع لك مقابله. نحن نختار المحتوى الذي يحقق أعلى معدلات الاحتفاظ بالمشاهد، وهو السر الحقيقي لتصدر النتائج وجني الأرباح.
        </p>
      </div>
    </div>
  );
}

function SecurityProcessView() {
  const steps = [
    {
      title: "1. تحليل المحتوى والسيناريو",
      desc: "نبدأ بمشاهدة العمل الفني (فيلم/مسلسل) بدقة، ثم نكتب سيناريو أصلي 100% يركز على النقاط الجوهرية والتحليل النقدي، لضمان القيمة الإضافية.",
      icon: "✍️",
      color: "bg-blue-500/10 text-blue-400"
    },
    {
      title: "2. التعليق الصوتي المتقدم (AI)",
      desc: "نستخدم أحدث تقنيات الذكاء الاصطناعي لتوليد أصوات بشرية طبيعية جداً (Natural AI) يصعب تفريقها عن الحقيقة، متوافقة تماماً مع سياسات يوتيوب وتضمن قبول الربح.",
      icon: "🎙️",
      color: "bg-purple-500/10 text-purple-400"
    },
    {
      title: "3. المونتاج السينمائي المتقدم",
      desc: "نقوم بتغيير الألوان، زوايا الكاميرا، إضافة انتقالات خفية، وعمل 'Zoom' حركي كل عدة ثوانٍ. هذه التقنيات تجعل الفيديو يمر من فلاتر الـ Content ID.",
      icon: "🎬",
      color: "bg-red-500/10 text-red-400"
    },
    {
      title: "4. التدقيق النهائي والأمان",
      desc: "قبل التسليم، يمر الفيديو باختبار 'فحص الحقوق' الداخلي للتأكد من عدم وجود أي مطالبات، مما يضمن لك تجربة نشر خالية من المتاعب.",
      icon: "🛡️",
      color: "bg-emerald-500/10 text-emerald-400"
    }
  ];

  const faqs = [
    {
      q: "هل أصوات الـ AI مرفوضة في يوتيوب؟",
      a: "الأصوات الروبوتية الجامدة هي المرفوضة. نحن نستخدم أصواتاً مطورة (Neural Voices) تمتلك طبقات صوتية ومشاعر بشرية، وهي مقبولة تماماً في برنامج شركاء يوتيوب."
    },
    {
      q: "ماذا لو حصل الفيديو على مخالفة؟",
      a: "نحن نضمن أعمالنا بنسبة 99%. في حال وجود أي ملاحظة تقنية، نقوم بتعديل الفيديو فوراً أو تعويضك وفقاً لسياسة ضمان ملخصات PRO."
    },
    {
      q: "كيف تضمنون عدم تكرار المحتوى؟",
      a: "كل فيديو يخرج من منصتنا فريد من نوعه (Unique Hash). السيناريو يُكتب من الصفر، والمونتاج يُنفذ بشكل يدوي احترافي."
    }
  ];

  const evidence = [
    {
      point: "سياسة الاستخدام العادل (Fair Use)",
      detail: "تنص المادة 107 من قانون حقوق الطبع والنشر على أن المحتوى التعليمي، النقدي، والإخباري المحول (Transformed) مسموح به تماماً.",
      proof: "نحن نحول الفيلم الطويل إلى ملخص نقدي تعليمي قصير، وهذا هو صلب 'الاستخدام العادل'."
    },
    {
      point: "برنامج شركاء يوتيوب (YPP)",
      detail: "يوتيوب يشترط 'القيمة التعليمية' أو 'الإبداع في التقديم' لقبول القنوات في تفعيل الربح.",
      proof: "نظامنا الصوتي المتقدم يضمن تقديم محتوى إبداعي يبتعد عن الرتابة، وهو ما تطلبه لجان المراجعة في يوتيوب."
    },
    {
      point: "تجاوز فلاتر Content ID",
      detail: "النظام التلقائي يبحث عن لقطات خام متطابقة لفترات طويلة.",
      proof: "نعتمد سياسة 'القطع كل 5 ثوانٍ' مع تعديلات بصرية شاملة، مما يجعل بصمة الفيديو الرقمية مختلفة تماماً عن العمل الأصلي."
    }
  ];

  return (
    <div className="space-y-16 pb-20 overflow-hidden" dir="rtl">
      {/* Hero Section */}
      <div className="relative p-12 md:p-20 rounded-[4rem] glass overflow-hidden border border-white/5 shadow-premium">
        <div className="absolute inset-0 z-0">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] animate-pulse delay-700" />
        </div>
        
        <div className="relative z-10 text-center space-y-8 max-w-4xl mx-auto">
          <Badge variant="danger" className="px-6 py-2 text-sm">دليل الأمان والجودة المطور</Badge>
          <h2 className="text-4xl md:text-7xl font-display font-black tracking-tighter leading-tight">
            كيف نسحق <span className="text-accent-red text-glow">المستحيل</span> بكل أمان؟ 🎬
          </h2>
          <p className="text-xl text-slate-400 font-bold leading-relaxed">
            نحن لا نبيع فيدوهات، نحن نبيع <span className="text-white">تكنولوجيا الأمان</span> وصناعة المحتوى التي تصمد أمام أقوى فلاتر اليوتيوب العالمية.
          </p>
        </div>
      </div>

      {/* Creation Process Steps */}
      <div className="space-y-10">
        <div className="flex items-center gap-6">
          <div className="w-2 h-10 bg-accent-red rounded-full" />
          <h3 className="text-3xl font-display font-black text-white">بروتوكول التصنيع الرقمي 🚀</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="h-full group hover:border-accent-red/30 transition-all duration-500 p-8 rounded-[3rem] bg-white/[0.02]">
                <div className={cn("w-20 h-20 rounded-3xl flex items-center justify-center mb-8 text-4xl shadow-lg transition-transform group-hover:scale-110 group-hover:rotate-6", step.color)}>
                  {step.icon}
                </div>
                <h4 className="text-2xl font-black mb-4 group-hover:text-white transition-colors">{step.title}</h4>
                <p className="text-slate-500 font-bold leading-relaxed">{step.desc}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>

      {/* FAQ & Evidence Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-10">
          <div className="flex items-center gap-6">
            <div className="w-2 h-10 bg-blue-500 rounded-full" />
            <h3 className="text-3xl font-display font-black text-white">الأسئلة الشائعة والأمان 🔎</h3>
          </div>
          
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <details key={i} className="group glass rounded-3xl border border-white/5 overflow-hidden">
                <summary className="flex items-center justify-between p-6 cursor-pointer list-none hover:bg-white/5 transition-colors">
                  <span className="text-lg font-black text-white">{faq.q}</span>
                  <ChevronLeft className="w-5 h-5 text-slate-500 group-open:-rotate-90 transition-transform" />
                </summary>
                <div className="p-6 pt-0 text-slate-400 font-bold leading-relaxed">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>

          <div className="space-y-6 pt-6">
            <p className="text-slate-500 font-black uppercase tracking-widest text-xs">الأدلة القانونية</p>
            {evidence.map((item, i) => (
              <Card key={i} className="p-8 border-white/5 hover:border-blue-500/20 transition-all rounded-[2.5rem] bg-white/[0.01]">
                <div className="flex gap-6">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 shrink-0">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div className="space-y-2">
                    <h5 className="text-lg font-black text-white">{item.point}</h5>
                    <p className="text-slate-500 font-medium text-sm leading-relaxed">{item.detail}</p>
                    <div className="pt-2 px-4 py-2 bg-emerald-500/5 border-r-4 border-emerald-500/30 text-emerald-400 text-xs font-bold mt-2">
                      ✅ النتيجة: {item.proof}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div className="relative">
          <Card className="h-full bg-gradient-to-br from-bg-sidebar to-transparent border-white/5 p-12 rounded-[4rem] overflow-hidden sticky top-32">
            <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '40px 40px' }} />
            
            <div className="relative z-10 space-y-8">
              <div className="w-20 h-20 premium-gradient-red rounded-3xl flex items-center justify-center shadow-red-glow">
                <Youtube className="w-10 h-10 text-white" />
              </div>
              
              <h4 className="text-3xl font-black">رسالة التقنيين والمختصين 👨‍💻</h4>
              <p className="text-slate-400 text-lg font-medium leading-relaxed">
                "بصفتنا منصة رائدة، نحن نواكب تحديثات يوتيوب بشكل يومي. استخدامنا للذكاء الاصطناعي الصوتي (Natural AI) ليس مجرد توفير للوقت، بل هو لزيادة دقة ومخارج الحروف التي تفهمها محركات البحث، مما يرفع من رتبة الفيديو (Ranking) دون أي مخاطرة."
              </p>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="p-6 rounded-3xl bg-white/5 border border-white/10 text-center">
                  <p className="text-xs text-slate-500 uppercase font-black tracking-widest mb-2">معدل القبول</p>
                  <p className="text-3xl font-black text-emerald-400">100%</p>
                </div>
                <div className="p-6 rounded-3xl bg-white/5 border border-white/10 text-center">
                  <p className="text-xs text-slate-500 uppercase font-black tracking-widest mb-2">جودة الصوت</p>
                  <p className="text-3xl font-black text-blue-400">48kHz</p>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-black text-xs uppercase tracking-widest">تجاوز حقوق النشر</span>
                  <span className="text-emerald-400 font-black">99.9%</span>
                </div>
                <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    whileInView={{ width: '99.9%' }}
                    className="h-full bg-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.5)]" 
                  />
                </div>
              </div>

              <Button 
                variant="primary" 
                glow 
                className="w-full h-16 text-lg font-black rounded-2xl"
                onClick={() => window.open('https://support.google.com/youtube/answer/1311392', '_blank')}
              >
                قراءة سياسات الربح الرسمية <ArrowRight className="w-5 h-5 mr-3" />
              </Button>

              <div className="pt-4 flex items-center justify-center gap-4 text-[10px] font-black text-slate-700 uppercase tracking-[0.2em]">
                <ShieldCheck className="w-4 h-4" /> معتمد رسمياً من ملخصات PRO
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function YouTubePoliciesView() {
  const policies = [
    {
      title: "محتوى أصلي وحصري",
      desc: "جميع الملخصات التي ننتجها تعتمد على كتابة سيناريو أصلي وتعليق صوتي بشري أو احترافي، مما يضمن عدم اعتبار المحتوى مكرراً.",
      icon: Sparkles,
      color: "text-accent-red"
    },
    {
      title: "الاستخدام العادل (Fair Use)",
      desc: "نلتزم بمعايير الاستخدام العادل من خلال إضافة قيمة تعليمية وترفيهية ونقدية للمقاطع المستخدمة، مع تعديلات بصرية تمنع المطالبات.",
      icon: ShieldCheck,
      color: "text-accent-gold"
    },
    {
      title: "تجنب حقوق النشر",
      desc: "نستخدم تقنيات مونتاج متقدمة (تغيير الألوان، الزوم، الانتقالات) لضمان مرور الفيديو من فلاتر حقوق النشر التلقائية.",
      icon: Video,
      color: "text-accent-teal"
    },
    {
      title: "تحقيق الربح (Monetization)",
      desc: "فيديوهاتنا مصممة خصيصاً لتكون مقبولة في برنامج شركاء يوتيوب، مما يتيح لك تفعيل الإعلانات والربح من قناتك بأمان.",
      icon: DollarSign,
      color: "text-emerald-400"
    }
  ];

  return (
    <div className="space-y-12 pb-20">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold uppercase tracking-widest mb-4">
          <Youtube className="w-4 h-4" /> ضمان التوافق التام
        </div>
        <h2 className="text-4xl md:text-5xl font-display font-black tracking-tight">سياسات يوتيوب والأمان 🛡️</h2>
        <p className="text-slate-400 text-lg">نحن ندرك أهمية قناتك، لذا نصمم كل ثانية في الفيديو لتكون متوافقة تماماً مع شروط يوتيوب الصارمة.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {policies.map((p, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="h-full group hover:border-white/20 transition-all duration-500">
              <div className={cn("w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform", p.color)}>
                <p.icon className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3">{p.title}</h3>
              <p className="text-slate-400 leading-relaxed">{p.desc}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card className="bg-gradient-to-br from-red-900/20 to-transparent border-red-500/20 p-8 md:p-12 overflow-hidden relative">
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 space-y-4">
            <h3 className="text-2xl font-black">لماذا تختار ملخصات PRO؟</h3>
            <ul className="space-y-3">
              {[
                "تعديلات بصرية كل 3-5 ثوانٍ لمنع الكشف التلقائي.",
                "تعليق صوتي بشري يضيف قيمة حقيقية للمحتوى.",
                "سيناريو مكتوب من قبل خبراء سينمائيين.",
                "ضمان استرجاع العملات في حال وجود أي مشكلة تقنية."
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="w-full md:w-64 aspect-square bg-white/5 rounded-3xl border border-white/10 flex items-center justify-center relative group">
             <div className="absolute inset-0 bg-red-500/20 blur-3xl rounded-full group-hover:bg-red-500/40 transition-colors" />
             <ShieldCheck className="w-32 h-32 text-red-500 relative z-10 animate-pulse" />
          </div>
        </div>
      </Card>
    </div>
  );
}

function MonthlyPackagesView() {
  const packages = [
    {
      name: "الباقة البرونزية",
      price: "10",
      videos: "5 فيديوهات",
      features: ["جودة 1080p", "تعليق صوتي احترافي", "دعم فني 24/7", "تعديلات مجانية"],
      color: "from-orange-500/20 to-transparent",
      borderColor: "border-orange-500/30",
      buttonColor: "bg-orange-600 hover:bg-orange-500"
    },
    {
      name: "الباقة الفضية",
      price: "30",
      videos: "15 فيديو",
      features: ["جودة 1080p", "أولوية تنفيذ متوسطة", "تعليق صوتي احترافي", "دعم فني 24/7"],
      color: "from-slate-400/20 to-transparent",
      borderColor: "border-slate-400/30",
      buttonColor: "bg-slate-500 hover:bg-slate-400"
    },
    {
      name: "الباقة الذهبية",
      price: "60",
      videos: "30 فيديو",
      features: ["جودة 4K", "أولوية في التنفيذ", "سيناريو احترافي جداً", "دعم فني VIP", "تعديلات غير محدودة"],
      popular: true,
      color: "from-yellow-500/20 to-transparent",
      borderColor: "border-yellow-500/30",
      buttonColor: "bg-yellow-600 hover:bg-yellow-500"
    },
    {
      name: "الباقة البلاتينية",
      price: "120",
      videos: "60 فيديو",
      features: ["جودة 4K فائقة", "تنفيذ سريع جداً", "مدير حساب خاص", "تدقيق لغوي شامل"],
      color: "from-indigo-500/20 to-transparent",
      borderColor: "border-indigo-500/30",
      buttonColor: "bg-indigo-600 hover:bg-indigo-500"
    },
    {
      name: "الباقة الماسية",
      price: "240",
      videos: "120 فيديو",
      features: ["كل المميزات السابقة", "بحث عن أفكار تريند", "خصم 20% على الطلبات الإضافية", "استشارات تسويقية"],
      color: "from-blue-500/20 to-transparent",
      borderColor: "border-blue-500/30",
      buttonColor: "bg-blue-600 hover:bg-blue-500"
    }
  ];

  return (
    <div className="space-y-12 pb-20">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h2 className="text-4xl md:text-5xl font-display font-black tracking-tight">الباقات الشهرية الموفرة 📦</h2>
        <p className="text-slate-400 text-lg">سعر الفيديو (10 دقائق) بـ 2 دولار فقط ضمن الباقات!</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {packages.map((pkg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="relative"
          >
            {pkg.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 bg-yellow-500 text-black text-[10px] font-black px-4 py-1 rounded-full uppercase tracking-widest shadow-xl shadow-yellow-500/20">
                الأكثر طلباً
              </div>
            )}
            <Card className={cn(
              "h-full flex flex-col p-8 border-2 transition-all duration-500 hover:scale-[1.02]",
              pkg.borderColor,
              pkg.popular ? "bg-white/[0.05]" : "bg-white/[0.02]"
            )}>
              <div className="mb-8">
                <h3 className="text-2xl font-black mb-2">{pkg.name}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-white">${pkg.price}</span>
                  <span className="text-slate-500 font-bold">/ شهرياً</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 mb-8 text-center">
                <p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1">عدد الفيديوهات</p>
                <p className="text-2xl font-black text-white">{pkg.videos}</p>
              </div>

              <ul className="space-y-4 mb-10 flex-1">
                {pkg.features.map((feat, j) => (
                  <li key={j} className="flex items-center gap-3 text-sm text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <Button className={cn("w-full py-6 text-lg font-black rounded-2xl", pkg.buttonColor)}>
                اشترك الآن
              </Button>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="text-center p-8 glass rounded-3xl border border-white/5">
        <p className="text-slate-400">تحتاج باقة مخصصة لأكثر من 100 فيديو؟ <button className="text-accent-red font-bold hover:underline">تواصل معنا مباشرة</button></p>
      </div>
    </div>
  );
}

function DesignView() {
  const designs = [
    { title: 'تصميم غلاف يوتيوب (Banner)', price: '100 عملة', icon: Image, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { title: 'تصميم صورة مصغرة (Thumbnail)', price: '50 عملة', icon: Camera, color: 'text-red-400', bg: 'bg-red-400/10' },
    { title: 'تصميم شعار قناة (Logo)', price: '150 عملة', icon: PenTool, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
    { title: 'هوية بصرية كاملة', price: '400 عملة', icon: Palette, color: 'text-purple-400', bg: 'bg-purple-400/10' }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-12 pb-20"
    >
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-3 px-6 py-2 rounded-full bg-accent-red/10 border border-accent-red/20 text-accent-red text-xs font-black uppercase tracking-widest mb-4">
          <Palette className="w-4 h-4" /> خدمات التصميم الاحترافي
        </div>
        <h2 className="text-4xl md:text-6xl font-display font-black tracking-tighter leading-tight">
          تميز بـ <span className="text-accent-red text-glow">هوية بصرية</span> ساحرة ✨
        </h2>
        <p className="text-xl text-slate-400 font-medium">نصمم لك أغلفة وصور مصغرة ترفع نسبة النقر إلى الظهور (CTR) وتجعل قناتك تبدو كـ براند عالمي.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {designs.map((item, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="h-full p-8 group hover:scale-105 transition-all duration-500 border-white/5 relative overflow-hidden bg-white/[0.02]">
               <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
               <div className={cn("relative z-10 w-16 h-16 rounded-2xl flex items-center justify-center mb-8 shadow-2xl group-hover:rotate-6 transition-transform", item.bg)}>
                  <item.icon className={cn("w-8 h-8", item.color)} strokeWidth={2.5} />
               </div>
               <div className="relative z-10 space-y-4">
                 <h3 className="text-2xl font-black text-white group-hover:text-accent-red transition-colors">{item.title}</h3>
                 <div className="flex items-center gap-2">
                   <p className="text-3xl font-display font-black text-white">{item.price}</p>
                   {/* <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-white/5 px-2 py-1 rounded-md">سعر ثابت</span> */}
                 </div>
                 <div className="pt-4">
                    <Button className="w-full bg-white/5 hover:bg-accent-red text-white border border-white/10 group-hover:border-accent-red transition-all py-6 rounded-2xl font-black">طلب الخدمة الآن</Button>
                 </div>
               </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="p-10 md:p-16 rounded-[4rem] bg-gradient-to-br from-accent-red/20 via-bg-sidebar to-transparent border border-white/5 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group">
         <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-accent-red/5 rounded-full blur-[120px] -mr-64 -mt-64 animate-pulse" />
         
         <div className="relative z-10 w-28 h-28 rounded-[2.5rem] bg-accent-red/20 flex items-center justify-center text-accent-red shrink-0 shadow-red-glow">
            <Sparkles className="w-14 h-14" />
         </div>
         <div className="relative z-10 flex-1 space-y-4 text-center md:text-right">
            <h4 className="text-3xl md:text-5xl font-display font-black tracking-tighter">هل تمتلك رؤية خاصة؟ 🎨</h4>
            <p className="text-slate-400 text-lg md:text-xl font-medium leading-relaxed">فريق المصممين لدينا جاهز لتحويل أي فكرة معقدة إلى واقع بصري مذهل. نحن لسنا مجرد مصممين، نحن شركاء نجاح في رحلتك على اليوتيوب.</p>
         </div>
         <Button glow size="xl" className="relative z-10 bg-accent-red hover:bg-red-500 text-white shadow-2xl shadow-red-950/40 px-12 h-20 text-xl rounded-[2rem]">
            مشاهدة المعرض <ChevronLeft className="w-6 h-6 mr-2" />
         </Button>
      </div>
    </motion.div>
  );
}
