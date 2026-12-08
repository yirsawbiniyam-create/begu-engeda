import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MessageSquare,
  Megaphone,
  Send,
  Search,
  Check,
  CheckCheck,
  Trash2,
  Clock,
  Shield,
  ShieldCheck,
  Building2,
  Users,
  ArrowLeft,
  AlertTriangle,
  Plus,
  PauseCircle,
  PlayCircle,
  MessagesSquare,
  Loader2,
  Calendar,
  X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import {
  getAccurateNowMs,
  formatEthiopiaTime,
  formatEthiopiaShortDate,
  formatEthiopiaDate,
  formatEthiopiaDateTime,
} from '../lib/serverTime';

export const ADMIN_DESK_UID = 'regional_admin_desk';

export interface MessagingContact {
  uid: string;
  name: string;
  subtitle: string;
  role: string;
  category: 'admin' | 'hotel' | 'police';
  phoneNumber?: string;
}

export interface DirectMessageRecord {
  id: string;
  senderUid: string;
  senderName: string;
  senderRole: string;
  recipientUid: string;
  recipientName: string;
  recipientRole: string;
  participants: string[];
  body: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  _hasPendingWrites?: boolean;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  targetAudience: 'all' | 'hotels' | 'police';
  priority: 'normal' | 'urgent';
  durationDays: number;
  expiresAt: string;
  isActive: boolean;
  createdByUid: string;
  createdByName: string;
  createdAt: string;
  updatedAt?: string;
}

interface MessagingCenterProps {
  myCommUid: string;
  myDisplayName: string;
  myRole: string;
  isRegionalAdmin: boolean;
  contacts: MessagingContact[];
  directMessages: DirectMessageRecord[];
  announcements: AnnouncementRecord[];
  activeAnnouncements: AnnouncementRecord[];
  acknowledgedMap: Record<string, string>;
  initialSubTab?: 'private' | 'announcements';
  selectedPeerUid: string | null;
  onSelectPeerUid: (uid: string | null) => void;
  onSendDirectMessage: (recipient: MessagingContact, body: string) => Promise<void>;
  onSendBulkDirectMessage?: (
    recipients: MessagingContact[],
    body: string
  ) => Promise<number>;
  onMarkMessagesRead: (messageIds: string[]) => Promise<void>;
  onDeleteDirectMessage: (messageId: string) => Promise<void>;
  onCreateAnnouncement: (payload: {
    title: string;
    body: string;
    targetAudience: 'all' | 'hotels' | 'police';
    priority: 'normal' | 'urgent';
    durationDays: number;
  }) => Promise<void>;
  onToggleAnnouncementActive: (announcement: AnnouncementRecord) => Promise<void>;
  onUpdateAnnouncementDuration: (
    announcement: AnnouncementRecord,
    newDays: number
  ) => Promise<void>;
  onDeleteAnnouncement: (announcementId: string) => Promise<void>;
  onAcknowledgeAnnouncement: (announcement: AnnouncementRecord) => void;
  commsError?: string | null;
}

const getRoleBadgeLabel = (role: string) => {
  switch (role) {
    case 'regional_police':
      return 'የክልል አድሚን / Admin';
    case 'receptionist':
      return 'አልጋ ቤት / Hotel';
    case 'zone_police':
      return 'ዞን ፖሊስ / Zone';
    case 'city_police':
      return 'ከተማ ፖሊስ / City';
    case 'wereda_police':
      return 'ወረዳ ፖሊስ / Wereda';
    case 'kebele_police':
      return 'ቀበሌ ፖሊስ / Kebele';
    default:
      return role?.replace('_', ' ') || 'User';
  }
};

const getAudienceLabel = (audience: 'all' | 'hotels' | 'police') => {
  if (audience === 'hotels') return 'ለአልጋ ቤቶች ብቻ / Hotels Only';
  if (audience === 'police') return 'ለፖሊሶች ብቻ / Police Only';
  return 'ለሁሉም ተጠቃሚዎች / All Users';
};

export const getAnnouncementRemainingInfo = (expiresAt: string, nowMs = getAccurateNowMs()) => {
  const expMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expMs)) {
    return { isExpired: true, label: 'ጊዜው አልፏል / Expired', hoursLeft: 0 };
  }
  const diffMs = expMs - nowMs;
  if (diffMs <= 0) {
    return { isExpired: true, label: 'ጊዜው አልፏል / Expired', hoursLeft: 0 };
  }
  const totalHours = Math.ceil(diffMs / 3600000);
  const daysLeft = Math.floor(diffMs / 86400000);
  const remHours = Math.floor((diffMs % 86400000) / 3600000);
  if (daysLeft >= 1) {
    return {
      isExpired: false,
      label:
        remHours > 0
          ? `ቀሪ ${daysLeft} ቀን ከ${remHours} ሰዓት`
          : `ቀሪ ${daysLeft} ቀን`,
      hoursLeft: totalHours,
    };
  }
  return {
    isExpired: false,
    label: `ቀሪ ${Math.max(1, totalHours)} ሰዓት`,
    hoursLeft: totalHours,
  };
};

export const MessagingCenter: React.FC<MessagingCenterProps> = ({
  myCommUid,
  myRole,
  isRegionalAdmin,
  contacts,
  directMessages,
  announcements,
  activeAnnouncements,
  acknowledgedMap,
  initialSubTab = 'private',
  selectedPeerUid,
  onSelectPeerUid,
  onSendDirectMessage,
  onSendBulkDirectMessage,
  onMarkMessagesRead,
  onDeleteDirectMessage,
  onCreateAnnouncement,
  onToggleAnnouncementActive,
  onUpdateAnnouncementDuration,
  onDeleteAnnouncement,
  onAcknowledgeAnnouncement,
  commsError,
}) => {
  const [subTab, setSubTab] = useState<'private' | 'announcements'>(initialSubTab);
  const [contactSearch, setContactSearch] = useState('');
  const [contactCategoryFilter, setContactCategoryFilter] = useState<
    'all' | 'hotel' | 'police' | 'unread'
  >('all');
  const [draftMessage, setDraftMessage] = useState('');
  const [isSendingDm, setIsSendingDm] = useState(false);
  const [dmError, setDmError] = useState<string | null>(null);
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState<string | null>(null);

  // Admin Bulk Direct Message composer modal
  const [showBulkDmModal, setShowBulkDmModal] = useState(false);
  const [bulkDmAudience, setBulkDmAudience] = useState<'all' | 'hotels' | 'police'>('all');
  const [bulkDmBody, setBulkDmBody] = useState('');
  const [isSendingBulkDm, setIsSendingBulkDm] = useState(false);
  const [bulkDmFeedback, setBulkDmFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Announcement creation & management state (Admin)
  const [showAnnouncementForm, setShowAnnouncementForm] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annAudience, setAnnAudience] = useState<'all' | 'hotels' | 'police'>('all');
  const [annPriority, setAnnPriority] = useState<'normal' | 'urgent'>('normal');
  const [annDurationDays, setAnnDurationDays] = useState<number>(7);
  const [isPublishingAnn, setIsPublishingAnn] = useState(false);
  const [annFormFeedback, setAnnFormFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [annListFilter, setAnnListFilter] = useState<'all' | 'active' | 'expired'>('all');
  const [confirmDeleteAnnId, setConfirmDeleteAnnId] = useState<string | null>(null);
  const [editingDurationAnnId, setEditingDurationAnnId] = useState<string | null>(null);
  const [editingDurationValue, setEditingDurationValue] = useState<number>(7);
  const [busyAnnId, setBusyAnnId] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Build merged contacts list (include any peer who messaged us even if missing from directory)
  const allContacts = useMemo(() => {
    const byUid = new Map<string, MessagingContact>();
    contacts.forEach((c) => {
      if (c.uid && c.uid !== myCommUid) {
        byUid.set(c.uid, c);
      }
    });

    directMessages.forEach((msg) => {
      const peerUid = msg.senderUid === myCommUid ? msg.recipientUid : msg.senderUid;
      if (!peerUid || peerUid === myCommUid || byUid.has(peerUid)) return;
      const peerName = msg.senderUid === myCommUid ? msg.recipientName : msg.senderName;
      const peerRole = msg.senderUid === myCommUid ? msg.recipientRole : msg.senderRole;
      byUid.set(peerUid, {
        uid: peerUid,
        name: peerName || 'User',
        subtitle: getRoleBadgeLabel(peerRole),
        role: peerRole || 'user',
        category:
          peerUid === ADMIN_DESK_UID || peerRole === 'regional_police'
            ? 'admin'
            : peerRole === 'receptionist'
              ? 'hotel'
              : 'police',
      });
    });

    return Array.from(byUid.values());
  }, [contacts, directMessages, myCommUid]);

  // Aggregate per-peer conversation stats
  const peerStats = useMemo(() => {
    const stats = new Map<
      string,
      { unreadCount: number; lastMessage: DirectMessageRecord | null; totalCount: number }
    >();

    directMessages.forEach((msg) => {
      const peerUid = msg.senderUid === myCommUid ? msg.recipientUid : msg.senderUid;
      if (!peerUid) return;
      const current = stats.get(peerUid) || {
        unreadCount: 0,
        lastMessage: null,
        totalCount: 0,
      };
      current.totalCount += 1;
      if (msg.recipientUid === myCommUid && !msg.isRead) {
        current.unreadCount += 1;
      }
      if (
        !current.lastMessage ||
        new Date(msg.createdAt).getTime() > new Date(current.lastMessage.createdAt).getTime()
      ) {
        current.lastMessage = msg;
      }
      stats.set(peerUid, current);
    });
    return stats;
  }, [directMessages, myCommUid]);

  const totalUnreadDmCount = useMemo(
    () => directMessages.filter((m) => m.recipientUid === myCommUid && !m.isRead).length,
    [directMessages, myCommUid]
  );

  const unackAnnouncementCount = useMemo(() => {
    if (isRegionalAdmin) return 0;
    return activeAnnouncements.filter((a) => {
      const token = a.updatedAt || a.createdAt;
      return acknowledgedMap[a.id] !== token;
    }).length;
  }, [activeAnnouncements, acknowledgedMap, isRegionalAdmin]);

  const sortedFilteredContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    return allContacts
      .filter((c) => {
        const stat = peerStats.get(c.uid);
        if (contactCategoryFilter === 'hotel' && c.category !== 'hotel') return false;
        if (contactCategoryFilter === 'police' && c.category !== 'police') return false;
        if (contactCategoryFilter === 'unread' && (!stat || stat.unreadCount === 0)) {
          return false;
        }
        if (!q) return true;
        return [c.name, c.subtitle, c.phoneNumber, getRoleBadgeLabel(c.role)]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const sa = peerStats.get(a.uid);
        const sb = peerStats.get(b.uid);
        const unreadDiff = (sb?.unreadCount || 0) - (sa?.unreadCount || 0);
        if (unreadDiff !== 0) return unreadDiff;
        const ta = sa?.lastMessage ? new Date(sa.lastMessage.createdAt).getTime() : 0;
        const tb = sb?.lastMessage ? new Date(sb.lastMessage.createdAt).getTime() : 0;
        if (tb !== ta) return tb - ta;
        if (a.category === 'admin' && b.category !== 'admin') return -1;
        if (b.category === 'admin' && a.category !== 'admin') return 1;
        return a.name.localeCompare(b.name);
      });
  }, [allContacts, contactSearch, contactCategoryFilter, peerStats]);

  // Auto-select Admin desk for users (so they can ask questions right away) or first contact on desktop for Admin
  useEffect(() => {
    if (subTab !== 'private' || selectedPeerUid || allContacts.length === 0) return;
    if (!isRegionalAdmin) {
      const adminPeer = allContacts.find((c) => c.uid === ADMIN_DESK_UID);
      if (adminPeer) {
        onSelectPeerUid(adminPeer.uid);
        return;
      }
    }
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      onSelectPeerUid(sortedFilteredContacts[0]?.uid || allContacts[0].uid);
    }
  }, [
    subTab,
    selectedPeerUid,
    allContacts,
    sortedFilteredContacts,
    isRegionalAdmin,
    onSelectPeerUid,
  ]);

  const selectedContact = useMemo(
    () => allContacts.find((c) => c.uid === selectedPeerUid) || null,
    [allContacts, selectedPeerUid]
  );

  const activeThreadMessages = useMemo(() => {
    if (!selectedPeerUid) return [];
    return directMessages
      .filter(
        (m) =>
          (m.senderUid === myCommUid && m.recipientUid === selectedPeerUid) ||
          (m.senderUid === selectedPeerUid && m.recipientUid === myCommUid)
      )
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  }, [directMessages, myCommUid, selectedPeerUid]);

  // Auto-mark unread messages in the active conversation as read
  useEffect(() => {
    if (subTab !== 'private' || !selectedPeerUid) return;
    const unreadIds = activeThreadMessages
      .filter((m) => m.recipientUid === myCommUid && !m.isRead && !m._hasPendingWrites)
      .map((m) => m.id);
    if (unreadIds.length > 0) {
      onMarkMessagesRead(unreadIds).catch((err) =>
        console.warn('markMessagesRead error:', err)
      );
    }
  }, [subTab, selectedPeerUid, activeThreadMessages, myCommUid, onMarkMessagesRead]);

  // Auto-scroll to newest message in thread
  useEffect(() => {
    if (subTab === 'private' && selectedPeerUid) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [subTab, selectedPeerUid, activeThreadMessages.length]);

  // Focus composer when switching to a peer on desktop or clicking Reply
  useEffect(() => {
    if (subTab === 'private' && selectedPeerUid) {
      const t = setTimeout(() => {
        composerRef.current?.focus({ preventScroll: true });
      }, 60);
      return () => clearTimeout(t);
    }
  }, [subTab, selectedPeerUid]);

  const handleSendMessageSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedContact || isSendingDm) return;
    const trimmed = draftMessage.trim();
    if (!trimmed) return;
    if (trimmed.length > 2000) {
      setDmError('መልዕክቱ ከ2000 ፊደላት መብለጥ የለበትም / Max 2000 characters allowed.');
      return;
    }
    try {
      setDmError(null);
      setIsSendingDm(true);
      await onSendDirectMessage(selectedContact, trimmed);
      setDraftMessage('');
    } catch (err: any) {
      console.error('Send message failed:', err);
      setDmError(err?.message || 'መልዕክቱን መላክ አልተቻለም / Failed to send message.');
    } finally {
      setIsSendingDm(false);
    }
  };

  const handleBulkDmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSendBulkDirectMessage || isSendingBulkDm) return;
    const trimmed = bulkDmBody.trim();
    if (!trimmed) return;
    if (trimmed.length > 2000) {
      setBulkDmFeedback({
        type: 'error',
        text: 'መልዕክቱ ከ2000 ፊደላት መብለጥ የለበትም / Max 2000 characters.',
      });
      return;
    }
    const targetContacts = allContacts.filter((c) => {
      if (bulkDmAudience === 'hotels') return c.category === 'hotel';
      if (bulkDmAudience === 'police') return c.category === 'police';
      return c.category === 'hotel' || c.category === 'police';
    });
    if (targetContacts.length === 0) {
      setBulkDmFeedback({
        type: 'error',
        text: 'በዚህ ምድብ ውስጥ የተመዘገቡ ተጠቃሚዎች የሉም / No users found in this group.',
      });
      return;
    }
    try {
      setIsSendingBulkDm(true);
      setBulkDmFeedback(null);
      const sentCount = await onSendBulkDirectMessage(targetContacts, trimmed);
      setBulkDmBody('');
      setBulkDmFeedback({
        type: 'success',
        text: `መልዕክቱ ለ${sentCount} ተጠቃሚዎች በየግል መልዕክት ሳጥናቸው ተልኳል! መልስ ሲጽፉ እዚሁ በግል ውይይት ይመጣል።`,
      });
    } catch (err: any) {
      console.error('Bulk DM error:', err);
      setBulkDmFeedback({
        type: 'error',
        text: err?.message || 'መልዕክቱን መላክ አልተቻለም / Failed to send messages.',
      });
    } finally {
      setIsSendingBulkDm(false);
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPublishingAnn) return;
    const cleanTitle = annTitle.trim();
    const cleanBody = annBody.trim();
    const cleanDays = Math.max(1, Math.min(365, Math.floor(Number(annDurationDays) || 1)));

    if (!cleanTitle || !cleanBody) {
      setAnnFormFeedback({
        type: 'error',
        text: 'እባክዎ የማስታወቂያውን ርዕስ እና መልዕክት ያስገቡ / Please enter title and message.',
      });
      return;
    }
    try {
      setIsPublishingAnn(true);
      setAnnFormFeedback(null);
      await onCreateAnnouncement({
        title: cleanTitle.slice(0, 140),
        body: cleanBody.slice(0, 3000),
        targetAudience: annAudience,
        priority: annPriority,
        durationDays: cleanDays,
      });
      setAnnTitle('');
      setAnnBody('');
      setAnnPriority('normal');
      setAnnDurationDays(7);
      setShowAnnouncementForm(false);
      setAnnFormFeedback({
        type: 'success',
        text: `ማስታወቂያው ለ${cleanDays} ቀን እንዲቆይ ሆኖ ለተጠቃሚዎች ተሰራጭቷል!`,
      });
    } catch (err: any) {
      console.error('Announcement publish error:', err);
      setAnnFormFeedback({
        type: 'error',
        text: err?.message || 'ማስታወቂያውን መላክ አልተቻለም / Failed to publish announcement.',
      });
    } finally {
      setIsPublishingAnn(false);
    }
  };

  const displayedAnnouncements = useMemo(() => {
    const nowMs = Date.now();
    if (!isRegionalAdmin) {
      return activeAnnouncements;
    }
    return announcements.filter((a) => {
      const rem = getAnnouncementRemainingInfo(a.expiresAt, nowMs);
      const isCurrentlyShowing = a.isActive && !rem.isExpired;
      if (annListFilter === 'active') return isCurrentlyShowing;
      if (annListFilter === 'expired') return !isCurrentlyShowing;
      return true;
    });
  }, [announcements, activeAnnouncements, isRegionalAdmin, annListFilter]);

  const quickTemplates = useMemo(() => {
    if (isRegionalAdmin) {
      return [
        'ጥያቄዎ ደርሶናል፤ መፍትሔ እየሰጠን ነው።',
        'እባክዎ ዝርዝር መረጃውን (ስም እና ስልክ) ይላኩልን።',
        'ችግሩ ተስተካክሏል፤ አሁን እንደገና መሞከር ይችላሉ።',
      ];
    }
    return [
      'ሰላም አድሚን፣ ስለ እንግዳ አመዘጋገብ ጥያቄ አለኝ።',
      'የአካውንት ወይም የይለፍ ቃል እርዳታ እፈልጋለሁ።',
      'አስቸኳይ ጉዳይ ስላለ እባክዎ መልስ ይስጡን።',
    ];
  }, [isRegionalAdmin]);

  return (
    <div className="space-y-4">
      {commsError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{commsError}</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber-600 shrink-0" />
            <span>መልዕክቶችና የጋራ ማስታወቂያ / Messages & Announcements</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {isRegionalAdmin
              ? 'ለአልጋ ቤቶች፣ ለፖሊሶች ወይም ለሁሉም መልዕክት ይጻፉ፤ ለጥያቄዎች መልስ ይስጡ እንዲሁም ማስታወቂያ ያውጡ'
              : 'ለክልል ፖሊስ አድሚን ወይም ለአካባቢዎ ፖሊሶች ጥያቄና መልዕክት ይጻፉ፤ ማስታወቂያዎችን ይከታተሉ'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('private')}
            className={cn(
              'px-3 py-2 rounded-lg text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer',
              subTab === 'private'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <MessagesSquare className="w-3.5 h-3.5 text-amber-400" />
            <span>መልዕክትና ጥያቄ / Chat</span>
            {totalUnreadDmCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black tabular-nums">
                {totalUnreadDmCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('announcements')}
            className={cn(
              'px-3 py-2 rounded-lg text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer',
              subTab === 'announcements'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>ማስታወቂያ / Announcements</span>
            {(isRegionalAdmin ? activeAnnouncements.length : unackAnnouncementCount) > 0 && (
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums',
                  subTab === 'announcements'
                    ? 'bg-white text-amber-800'
                    : isRegionalAdmin
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-rose-600 text-white'
                )}
              >
                {isRegionalAdmin ? activeAnnouncements.length : unackAnnouncementCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {subTab === 'private' ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-[320px_1fr] grid-rows-[minmax(0,1fr)] h-[calc(100dvh-235px)] min-h-[460px] max-h-[680px]">
          {/* Left: Private Contact List */}
          <div
            className={cn(
              'border-r border-slate-200 flex flex-col bg-slate-50/50 h-full min-h-0 overflow-hidden',
              selectedPeerUid ? 'hidden md:flex' : 'flex'
            )}
          >
            <div className="p-3 border-b border-slate-200/80 space-y-2.5 bg-white shrink-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <MessagesSquare className="w-3.5 h-3.5 text-emerald-600" />
                  የመልዕክት ተጠቃሚዎች ({allContacts.length})
                </span>
                {isRegionalAdmin && onSendBulkDirectMessage && (
                  <button
                    type="button"
                    onClick={() => {
                      setBulkDmFeedback(null);
                      setShowBulkDmModal(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition shadow-2xs"
                    title="ለብዙ ተጠቃሚዎች በግል መልዕክት ላክ"
                  >
                    <Send className="w-3 h-3" />
                    <span>ለቡድን ላክ</span>
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder="ስም፣ ሆቴል ወይም አድራሻ ፈልግ..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'ሁሉም' },
                    ...(isRegionalAdmin || myRole !== 'receptionist'
                      ? [{ id: 'hotel', label: 'አልጋ ቤቶች' } as const]
                      : []),
                    ...(isRegionalAdmin || myRole === 'receptionist'
                      ? [{ id: 'police', label: 'ፖሊሶች' } as const]
                      : []),
                    { id: 'unread', label: `ያልተነበቡ (${totalUnreadDmCount})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setContactCategoryFilter(item.id)}
                    className={cn(
                      'px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer',
                      contactCategoryFilter === item.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {sortedFilteredContacts.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  ምንም ተጠቃሚ አልተገኘም / No contacts match your filter
                </div>
              ) : (
                sortedFilteredContacts.map((contact) => {
                  const stat = peerStats.get(contact.uid);
                  const unread = stat?.unreadCount || 0;
                  const lastMsg = stat?.lastMessage;
                  const isSelected = selectedPeerUid === contact.uid;
                  return (
                    <button
                      key={contact.uid}
                      type="button"
                      onClick={() => {
                        setDmError(null);
                        onSelectPeerUid(contact.uid);
                      }}
                      className={cn(
                        'w-full text-left p-3 transition flex items-start gap-2.5 cursor-pointer',
                        isSelected
                          ? 'bg-amber-50/90 border-l-4 border-amber-600'
                          : unread > 0
                            ? 'bg-rose-50/40 hover:bg-amber-50/40'
                            : 'hover:bg-white'
                      )}
                    >
                      <div
                        className={cn(
                          'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-white shadow-2xs',
                          contact.category === 'admin'
                            ? 'bg-amber-600'
                            : contact.category === 'hotel'
                              ? 'bg-slate-800'
                              : 'bg-blue-700'
                        )}
                      >
                        {contact.category === 'admin' ? (
                          <Shield className="w-4 h-4" />
                        ) : contact.category === 'hotel' ? (
                          <Building2 className="w-4 h-4" />
                        ) : (
                          <Users className="w-4 h-4" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-xs font-extrabold text-slate-900 truncate">
                            {contact.name}
                          </p>
                          {lastMsg && (
                            <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                              {formatEthiopiaTime(lastMsg.createdAt)}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-semibold text-slate-500 truncate">
                          {getRoleBadgeLabel(contact.role)}
                          {contact.subtitle ? ` · ${contact.subtitle}` : ''}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <p
                            className={cn(
                              'text-[11px] truncate',
                              unread > 0
                                ? 'font-bold text-slate-900'
                                : 'text-slate-500'
                            )}
                          >
                            {lastMsg
                              ? `${lastMsg.senderUid === myCommUid ? 'እርስዎ: ' : ''}${lastMsg.body}`
                              : 'ውይይት ለመጀመር ይንኩ / Tap to message'}
                          </p>
                          {unread > 0 && (
                            <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 tabular-nums">
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Active 1-on-1 Chat Thread */}
          <div
            className={cn(
              'flex flex-col h-full min-h-0 overflow-hidden bg-slate-50/30',
              !selectedPeerUid ? 'hidden md:flex' : 'flex'
            )}
          >
            {!selectedContact ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <MessageSquare className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-800">
                    ውይይት ለመጀመር ከግራ በኩል ተጠቃሚ ይምረጡ
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-md">
                    መልዕክት ለመላክ ወይም ለጥያቄዎች መልስ ለመስጠት ከግራ በኩል አልጋ ቤት ወይም ፖሊስ ይምረጡ።
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Thread Header */}
                <div className="p-3 sm:p-4 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectPeerUid(null)}
                      className="md:hidden px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      title="ተጠቃሚዎች / Back to contacts"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>ዝርዝር</span>
                    </button>
                    <div
                      className={cn(
                        'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white',
                        selectedContact.category === 'admin'
                          ? 'bg-amber-600'
                          : selectedContact.category === 'hotel'
                            ? 'bg-slate-900'
                            : 'bg-blue-700'
                      )}
                    >
                      {selectedContact.category === 'admin' ? (
                        <Shield className="w-4 h-4" />
                      ) : selectedContact.category === 'hotel' ? (
                        <Building2 className="w-4 h-4" />
                      ) : (
                        <Users className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-900 truncate">
                        {selectedContact.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {getRoleBadgeLabel(selectedContact.role)}
                        {selectedContact.subtitle ? ` · ${selectedContact.subtitle}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800 shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    ቀጥታ ውይይት / Direct Chat
                  </span>
                </div>

                {/* Messages Scroll Area */}
                <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-3">
                  {activeThreadMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                      <MessageSquare className="w-9 h-9 text-amber-400/70 mb-2" />
                      <p className="text-xs font-bold text-slate-700">
                        {isRegionalAdmin
                          ? `ለ ${selectedContact.name} መልዕክት ይጻፉ`
                          : `ለ ${selectedContact.name} ጥያቄ ወይም መልዕክት ይጻፉ`}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        ከታች ባለው መጻፊያ ሳጥን ውስጥ መልዕክትዎን ጽፈው «ላክ» የሚለውን ይጫኑ።
                      </p>
                    </div>
                  ) : (
                    activeThreadMessages.map((msg) => {
                      const isMine = msg.senderUid === myCommUid;
                      const canDelete = isRegionalAdmin || isMine;
                      return (
                        <div
                          key={msg.id}
                          className={cn(
                            'flex flex-col max-w-[85%] sm:max-w-[75%]',
                            isMine ? 'ml-auto items-end' : 'mr-auto items-start'
                          )}
                        >
                          <div
                            className={cn(
                              'rounded-2xl px-3.5 py-2.5 shadow-2xs text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words relative group',
                              isMine
                                ? 'bg-slate-900 text-white rounded-br-sm'
                                : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                            )}
                          >
                            {msg.body}
                          </div>
                          <div className="flex items-center gap-2 mt-1 px-1 text-[10px] text-slate-400 tabular-nums">
                            <span>{formatEthiopiaShortDate(msg.createdAt)}, {formatEthiopiaTime(msg.createdAt)}</span>
                            {isMine && (
                              <span
                                className={cn(
                                  'inline-flex items-center gap-0.5 font-semibold',
                                  msg.isRead ? 'text-emerald-600' : 'text-slate-400'
                                )}
                              >
                                {msg._hasPendingWrites ? (
                                  'በመላክ ላይ...'
                                ) : msg.isRead ? (
                                  <>
                                    <CheckCheck className="w-3 h-3" />
                                    ታይቷል
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-3 h-3" />
                                    ተልኳል
                                  </>
                                )}
                              </span>
                            )}
                            {canDelete && (
                              confirmDeleteMsgId === msg.id ? (
                                <span className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onDeleteDirectMessage(msg.id);
                                      setConfirmDeleteMsgId(null);
                                    }}
                                    className="text-rose-600 font-bold hover:underline cursor-pointer"
                                  >
                                    አጥፋ
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteMsgId(null)}
                                    className="text-slate-500 hover:underline cursor-pointer"
                                  >
                                    ተው
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteMsgId(msg.id)}
                                  className="text-slate-300 hover:text-rose-500 transition cursor-pointer"
                                  title="መልዕክቱን አጥፋ"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={threadEndRef} />
                </div>

                {/* Error Bar */}
                {dmError && (
                  <div className="mx-3 mb-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-2">
                    <span>{dmError}</span>
                    <button
                      type="button"
                      onClick={() => setDmError(null)}
                      className="text-rose-500 hover:text-rose-800 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Quick Question / Quick Reply Chips */}
                <div className="px-3 pt-2 pb-1 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto shrink-0">
                  <span className="text-[10px] font-bold text-slate-400 shrink-0">
                    {isRegionalAdmin ? 'ፈጣን መልስ:' : 'ፈጣን ጥያቄ:'}
                  </span>
                  {quickTemplates.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => {
                        setDraftMessage(tpl);
                        composerRef.current?.focus();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 hover:text-amber-900 border border-slate-200/80 text-[10px] font-semibold text-slate-700 whitespace-nowrap shrink-0 transition cursor-pointer"
                    >
                      {tpl}
                    </button>
                  ))}
                </div>

                {/* Composer */}
                <form
                  onSubmit={handleSendMessageSubmit}
                  className="p-3 bg-white border-t border-slate-200 flex items-end gap-2 shrink-0"
                >
                  <div className="flex-1">
                    <textarea
                      ref={composerRef}
                      rows={2}
                      maxLength={2000}
                      value={draftMessage}
                      onChange={(e) => setDraftMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessageSubmit();
                        }
                      }}
                      placeholder={`ለ ${selectedContact.name} መልዕክት ወይም ጥያቄ እዚህ ይጻፉ... (Enter ለመላክ)`}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white resize-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSendingDm || !draftMessage.trim()}
                    className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition shadow-xs disabled:opacity-45 cursor-pointer shrink-0 h-[44px]"
                  >
                    {isSendingDm ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>ላክ / Send</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Tab 2: Announcements */
        <div className="space-y-4">
          {annFormFeedback && (
            <div
              className={cn(
                'p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2',
                annFormFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              )}
            >
              <span>{annFormFeedback.text}</span>
              <button
                type="button"
                onClick={() => setAnnFormFeedback(null)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Admin Toolbar & Announcement Composer */}
          {isRegionalAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `ሁሉም (${announcements.length})` },
                      {
                        id: 'active',
                        label: `በስክሪን ላይ ያሉ (${activeAnnouncements.length})`,
                      },
                      {
                        id: 'expired',
                        label: `የቆሙ / ያለፈባቸው (${Math.max(0, announcements.length - activeAnnouncements.length)})`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setAnnListFilter(f.id)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer',
                        annListFilter === f.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowAnnouncementForm((prev) => !prev)}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  {showAnnouncementForm ? (
                    <>
                      <X className="w-4 h-4" />
                      ቅጹን ዝጋ
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      አዲስ ማስታወቂያ አውጣ / Post Announcement
                    </>
                  )}
                </button>
              </div>

              {showAnnouncementForm && (
                <form
                  onSubmit={handlePublishAnnouncement}
                  className="pt-4 border-t border-slate-200 space-y-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        የማስታወቂያው ርዕስ / Title *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={140}
                        value={annTitle}
                        onChange={(e) => setAnnTitle(e.target.value)}
                        placeholder="ለምሳሌ፡ የእንግዶች መዝገብ አመዘጋገብ መመሪያ..."
                        className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-slate-700 block mb-1">
                          ተቀባዮች / Audience
                        </label>
                        <select
                          value={annAudience}
                          onChange={(e) =>
                            setAnnAudience(e.target.value as 'all' | 'hotels' | 'police')
                          }
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          <option value="all">ሁሉም ተጠቃሚዎች / All Users</option>
                          <option value="hotels">አልጋ ቤቶች ብቻ / Hotels Only</option>
                          <option value="police">ፖሊሶች ብቻ / Police Only</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-700 block mb-1">
                          አስፈላጊነት / Priority
                        </label>
                        <select
                          value={annPriority}
                          onChange={(e) =>
                            setAnnPriority(e.target.value as 'normal' | 'urgent')
                          }
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          <option value="normal">መደበኛ / Normal</option>
                          <option value="urgent">አስቸኳይ / Urgent</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      የማስታወቂያው ሙሉ ጽሑፍ / Message *
                    </label>
                    <textarea
                      required
                      rows={4}
                      maxLength={3000}
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      placeholder="ለአልጋ ቤቶች፣ ለፖሊሶች ወይም ለሁሉም ተጠቃሚዎች በስክሪን ላይ የሚታይ ማስታወቂያ እዚህ ይጻፉ..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                    />
                  </div>

                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-700" />
                        ማስታወቂያው በስክሪን ላይ ስንት ቀን ይቆይ? / Display Duration (Days)
                      </label>
                      <span className="text-[11px] font-bold text-amber-800 tabular-nums">
                        የሚያበቃበት ቀን:{' '}
                        {formatEthiopiaDateTime(
                          getAccurateNowMs() +
                            Math.max(1, Math.min(365, annDurationDays || 1)) * 86400000
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {[1, 3, 7, 14, 30].map((days) => (
                        <button
                          key={days}
                          type="button"
                          onClick={() => setAnnDurationDays(days)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer tabular-nums',
                            annDurationDays === days
                              ? 'bg-amber-600 text-white border-amber-600'
                              : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100'
                          )}
                        >
                          {days} ቀን
                        </button>
                      ))}
                      <div className="flex items-center gap-1.5 ml-1">
                        <span className="text-xs text-slate-600 font-semibold">ሌላ / Custom:</span>
                        <input
                          type="number"
                          min={1}
                          max={365}
                          value={annDurationDays}
                          onChange={(e) =>
                            setAnnDurationDays(
                              Math.max(1, Math.min(365, parseInt(e.target.value || '1', 10) || 1))
                            )
                          }
                          className="w-20 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-extrabold tabular-nums outline-none focus:ring-2 focus:ring-amber-500"
                        />
                        <span className="text-xs text-slate-600 font-semibold">ቀናት</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAnnouncementForm(false)}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      ተው / Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isPublishingAnn}
                      className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      {isPublishingAnn ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Megaphone className="w-4 h-4" />
                      )}
                      <span>ማስታወቂያውን ለቅ / Publish Now</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Announcements List */}
          {displayedAnnouncements.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <Megaphone className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-600">
                በአሁኑ ጊዜ ምንም ማስታወቂያ የለም / No announcements found
              </p>
              <p className="text-xs text-slate-400">
                {isRegionalAdmin
                  ? 'አዲስ ማስታወቂያ ለማውጣት ከላይ ያለውን «አዲስ ማስታወቂያ አውጣ» ቁልፍ ይጫኑ።'
                  : 'አድሚኑ ማስታወቂያ ሲለቅ እዚህ እና በስክሪንዎ ላይ ይታያል።'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedAnnouncements.map((ann) => {
                const rem = getAnnouncementRemainingInfo(ann.expiresAt);
                const isLive = ann.isActive && !rem.isExpired;
                const token = ann.updatedAt || ann.createdAt;
                const isAcked = acknowledgedMap[ann.id] === token;
                const isBusy = busyAnnId === ann.id;
                const adminContact = allContacts.find((c) => c.uid === ADMIN_DESK_UID);

                return (
                  <div
                    key={ann.id}
                    className={cn(
                      'bg-white rounded-2xl border p-4 sm:p-5 shadow-2xs space-y-3 transition',
                      !isLive
                        ? 'border-slate-200 opacity-80 bg-slate-50/70'
                        : ann.priority === 'urgent'
                          ? 'border-rose-300 bg-rose-50/30'
                          : 'border-amber-200'
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ann.priority === 'urgent' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-black uppercase">
                              <AlertTriangle className="w-3 h-3" />
                              አስቸኳይ / Urgent
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold">
                            {getAudienceLabel(ann.targetAudience)}
                          </span>
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-md border text-[10px] font-bold inline-flex items-center gap-1 tabular-nums',
                              isLive
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-slate-200 border-slate-300 text-slate-600'
                            )}
                          >
                            <Clock className="w-3 h-3" />
                            {!ann.isActive
                              ? 'በአድሚን ቆሟል / Paused'
                              : rem.label}
                          </span>
                        </div>
                        <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {ann.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {ann.createdByName} · {formatEthiopiaDateTime(ann.createdAt)} · ለ{ann.durationDays} ቀን (እስከ{' '}
                          {formatEthiopiaDate(ann.expiresAt)})
                        </p>
                      </div>

                      {!isRegionalAdmin && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {!isAcked ? (
                            <button
                              type="button"
                              onClick={() => onAcknowledgeAnnouncement(ann)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              ተረድቻለሁ / Acknowledge
                            </button>
                          ) : (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1">
                              <CheckCheck className="w-3.5 h-3.5" />
                              ተነቧል
                            </span>
                          )}
                          {adminContact && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectPeerUid(ADMIN_DESK_UID);
                                setSubTab('private');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                              በግል መልስ ጻፍ / Reply
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap bg-white/80 p-3 rounded-xl border border-slate-200/70">
                      {ann.body}
                    </p>

                    {isRegionalAdmin && (
                      <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setBusyAnnId(ann.id);
                              try {
                                await onToggleAnnouncementActive(ann);
                              } finally {
                                setBusyAnnId(null);
                              }
                            }}
                            className={cn(
                              'px-3 py-1.5 rounded-lg text-xs font-bold border inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50',
                              ann.isActive
                                ? 'bg-white hover:bg-amber-50 border-slate-200 text-slate-700'
                                : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white'
                            )}
                          >
                            {ann.isActive ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                                <span>አቁም / Pause</span>
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5" />
                                <span>መልሰህ አሳይ / Activate</span>
                              </>
                            )}
                          </button>

                          {editingDurationAnnId === ann.id ? (
                            <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                              <Calendar className="w-3.5 h-3.5 text-amber-700" />
                              <span className="text-[11px] font-semibold text-slate-700">ከዛሬ:</span>
                              <input
                                type="number"
                                min={1}
                                max={365}
                                value={editingDurationValue}
                                onChange={(e) =>
                                  setEditingDurationValue(
                                    Math.max(1, Math.min(365, parseInt(e.target.value || '1', 10) || 1))
                                  )
                                }
                                className="w-14 px-2 py-0.5 rounded border border-amber-300 bg-white text-xs font-bold tabular-nums"
                              />
                              <span className="text-[11px] font-semibold text-slate-700">ቀን</span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setBusyAnnId(ann.id);
                                  try {
                                    await onUpdateAnnouncementDuration(ann, editingDurationValue);
                                    setEditingDurationAnnId(null);
                                  } finally {
                                    setBusyAnnId(null);
                                  }
                                }}
                                className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer"
                              >
                                አስቀምጥ
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingDurationAnnId(null)}
                                className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer"
                              >
                                ተው
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDurationAnnId(ann.id);
                                setEditingDurationValue(ann.durationDays || 7);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span>ቀን አድስ / Set Days</span>
                            </button>
                          )}
                        </div>

                        {confirmDeleteAnnId === ann.id ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-rose-700">
                              እርግጠኛ ነዎት?
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyAnnId(ann.id);
                                try {
                                  await onDeleteAnnouncement(ann.id);
                                  setConfirmDeleteAnnId(null);
                                } finally {
                                  setBusyAnnId(null);
                                }
                              }}
                              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              አዎ አጥፋ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAnnId(null)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                            >
                              ተው
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAnnId(ann.id)}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>አጥፋ / Delete</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Admin Group Private Message Modal */}
      {showBulkDmModal && isRegionalAdmin && onSendBulkDirectMessage && (
        <div className="fixed inset-0 z-[105] flex items-center justify-center p-4">
          <div
            onClick={() => setShowBulkDmModal(false)}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
          />
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-amber-600" />
                <h4 className="text-sm font-extrabold text-slate-900">
                  ለተመረጠ ቡድን በግል መልዕክት ላክ / Direct Broadcast
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkDmModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBulkDmSubmit} className="p-4 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                ይህ መልዕክት ለእያንዳንዱ የተመረጠ ተጠቃሚ የግል መልዕክት ሳጥን (1-on-1) ይደርሳል፤ እያንዳንዳቸው መልሰው ከእርስዎ ጋር በግል መነጋገር ይችላሉ።
              </p>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: 'all',
                      label: 'ሁሉም ተጠቃሚዎች',
                      count: allContacts.filter((c) => c.category !== 'admin').length,
                    },
                    {
                      id: 'hotels',
                      label: 'አልጋ ቤቶች ብቻ',
                      count: allContacts.filter((c) => c.category === 'hotel').length,
                    },
                    {
                      id: 'police',
                      label: 'ፖሊሶች ብቻ',
                      count: allContacts.filter((c) => c.category === 'police').length,
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBulkDmAudience(opt.id)}
                    className={cn(
                      'p-2.5 rounded-xl border text-center transition cursor-pointer',
                      bulkDmAudience === opt.id
                        ? 'bg-amber-50 border-amber-500 text-amber-950 font-extrabold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 font-semibold hover:bg-slate-100'
                    )}
                  >
                    <p className="text-xs">{opt.label}</p>
                    <p className="text-[11px] text-amber-700 tabular-nums mt-0.5">
                      ({opt.count})
                    </p>
                  </button>
                ))}
              </div>

              <div>
                <textarea
                  required
                  rows={4}
                  maxLength={2000}
                  value={bulkDmBody}
                  onChange={(e) => setBulkDmBody(e.target.value)}
                  placeholder="የግል መልዕክቱን እዚህ ይጻፉ..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              {bulkDmFeedback && (
                <div
                  className={cn(
                    'p-3 rounded-xl border text-xs font-semibold',
                    bulkDmFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  )}
                >
                  {bulkDmFeedback.text}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkDmModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  ዝጋ / Close
                </button>
                <button
                  type="submit"
                  disabled={isSendingBulkDm || !bulkDmBody.trim()}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {isSendingBulkDm ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>መልዕክቱን ላክ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
