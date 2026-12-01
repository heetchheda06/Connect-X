import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  X, 
  Shield, 
  Bell, 
  MessageSquare, 
  UserX, 
  Trash2, 
  Archive, 
  Check, 
  Loader2, 
  AlertTriangle,
  Smartphone,
  Laptop,
  Globe,
  Clock,
  ExternalLink,
  LogOut,
  ShieldCheck,
  Image as ImageIcon,
  Upload,
  Sparkles,
  Download,
  AlertCircle,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';
import api from '../../api/axios.js';
import { 
  getSettingsApi, 
  updatePrivacySettingsApi, 
  updateNotificationSettingsApi, 
  updateChatPreferencesApi, 
  getBlockedUsersApi, 
  unblockUserApi,
  clearAllChatsApi,
  deleteAllChatsApi,
  archiveAllChatsApi,
  setWallpaperApi
} from '../../api/chat.api.js';
import { 
  exportDataApi, 
  deleteAccountApi, 
  cancelAccountDeletionApi 
} from '../../api/auth.api.js';
import { 
  registerPushSubscription, 
  unregisterPushSubscription, 
  isPushNotificationSupported 
} from '../../utils/push.js';
import { uploadFileApi } from '../../api/upload.api.js';
import { OCEAN_WALLPAPERS } from './WallpaperModal.jsx';
import { useChatStore } from '../../store/chatStore.js';
import { useAuthStore } from '../../store/authStore.js';
import { useAiStore } from '../../store/aiStore.js';
import AiOnboardingModal from './AiOnboardingModal.jsx';
import SoundSettingsPanel from './SoundSettingsPanel.jsx';
import { getMediaUrl } from '../../utils/file.js';
import Avatar from '../ui/Avatar.jsx';
import { toast } from 'react-hot-toast';

export default function SettingsModal({ isOpen, onClose }) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('privacy'); // 'privacy' | 'notifications' | 'chats' | 'blocked'
  const [mobileInDetail, setMobileInDetail] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Settings state
  const [privacy, setPrivacy] = useState({
    lastSeen: 'everyone',
    online: 'everyone',
    profilePhoto: 'everyone',
    about: 'everyone',
    readReceipts: true,
    addToGroups: 'everyone',
  });

  const [notifications, setNotifications] = useState({
    sound: true,
    messagePreview: true,
    desktop: true,
  });

  const [chatPrefs, setChatPrefs] = useState({
    enterIsSend: true,
    keepChatsArchived: true,
    linkPreviews: true,
    gifFamilyFriendly: true,
    gifAutoPlay: true,
    defaultWallpaper: 'default',
  });

  const [blockedUsers, setBlockedUsers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [uploadingWallpaper, setUploadingWallpaper] = useState(false);
  const [applyingToAll, setApplyingToAll] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  // User state & Data export / Account deletion state
  const { user, setUser } = useAuthStore();
  const [isExportingData, setIsExportingData] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isCancellingDeletion, setIsCancellingDeletion] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [isUpdatingPush, setIsUpdatingPush] = useState(false);

  const {
    settings: aiSettings,
    languages,
    providers,
    isUpdating: isUpdatingAi,
    updateSettings: updateAiSettings,
    fetchLanguages,
    fetchProviders: fetchAiProviders,
    fetchSettings: fetchAiSettings,
  } = useAiStore();

  const handleExportData = async () => {
    try {
      setIsExportingData(true);
      const blob = await exportDataApi();
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/zip' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `connectx-data-export-${user?.username || 'user'}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Your ConnectX data archive has been downloaded! 📦');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to export data');
    } finally {
      setIsExportingData(false);
    }
  };

  const handleCancelDeletion = async () => {
    try {
      setIsCancellingDeletion(true);
      const res = await cancelAccountDeletionApi();
      if (res.success) {
        setUser({ ...user, scheduledDeletionAt: null });
        toast.success('Account deletion request has been cancelled! 🎉');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel deletion');
    } finally {
      setIsCancellingDeletion(false);
    }
  };

  const handleScheduleDeletion = async (e) => {
    e?.preventDefault();
    try {
      setIsDeletingAccount(true);
      const res = await deleteAccountApi({ password: deletePassword, reason: deleteReason });
      if (res.success) {
        setUser({
          ...user,
          scheduledDeletionAt: res.data?.scheduledDeletionAt || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        });
        setIsDeleteModalOpen(false);
        setDeletePassword('');
        setDeleteReason('');
        toast.success('Account scheduled for deletion in 14 days.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule deletion. Please check your password.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleToggleDesktopNotifications = async (enable) => {
    try {
      setIsUpdatingPush(true);
      if (enable) {
        if (!isPushNotificationSupported()) {
          toast.error('Push notifications are not supported by your browser.');
          return;
        }
        await registerPushSubscription();
        await handleSaveNotifications({ ...notifications, desktop: true });
        toast.success('Desktop push notifications enabled! 🔔');
      } else {
        await unregisterPushSubscription();
        await handleSaveNotifications({ ...notifications, desktop: false });
        toast.success('Desktop push notifications disabled.');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update push notification settings');
    } finally {
      setIsUpdatingPush(false);
    }
  };

  const loadSessions = async () => {
    try {
      setLoadingSessions(true);
      const res = await api.get('/auth/sessions');
      if (res.data?.success && res.data.data?.sessions) {
        setSessions(res.data.data.sessions);
      }
    } catch (err) {
      console.error('Failed to load active sessions:', err);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (isOpen && activeTab === 'devices') {
      loadSessions();
    }
  }, [isOpen, activeTab]);

  const handleRevokeSession = async (sid) => {
    try {
      await api.delete(`/auth/sessions/${sid}`);
      setSessions((prev) => prev.filter((s) => s.sid !== sid));
      toast.success('Session logged out');
    } catch (err) {
      toast.error('Failed to log out session');
    }
  };

  const handleRevokeAllOtherSessions = async () => {
    if (!window.confirm('Log out from all other devices?')) return;
    try {
      await api.post('/auth/sessions/revoke-others');
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      toast.success('All other devices have been logged out');
    } catch (err) {
      toast.error('Failed to log out other devices');
    }
  };


  useEffect(() => {
    if (isOpen) {
      setMobileInDetail(false);
      loadSettings();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !mobileInDetail) return undefined;
    window.history.pushState({ settingsDetail: true }, '');
    const onPopState = () => {
      setMobileInDetail(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isOpen, mobileInDetail]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await getSettingsApi();
      if (res.success && res.data) {
        if (res.data.privacy) setPrivacy((prev) => ({ ...prev, ...res.data.privacy }));
        if (res.data.notifications) setNotifications((prev) => ({ ...prev, ...res.data.notifications }));
        if (res.data.chatPreferences) setChatPrefs((prev) => ({ ...prev, ...res.data.chatPreferences }));
      }
      const blockRes = await getBlockedUsersApi();
      if (blockRes.success && blockRes.data?.blocks) {
        setBlockedUsers(blockRes.data.blocks);
      }
      fetchAiSettings();
      fetchLanguages();
      fetchAiProviders();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleSavePrivacy = async (updated) => {
    setPrivacy(updated);
    try {
      await updatePrivacySettingsApi(updated);
      toast.success('Privacy settings saved ✨');
    } catch (err) {
      toast.error('Failed to update privacy settings');
    }
  };

  const handleSaveNotifications = async (updated) => {
    setNotifications(updated);
    try {
      await updateNotificationSettingsApi(updated);
      toast.success('Notification settings saved 🔔');
    } catch (err) {
      toast.error('Failed to update notification settings');
    }
  };

  const handleSaveChatPrefs = async (updated) => {
    setChatPrefs(updated);
    useAuthStore.getState().updateUser({
      gifFamilyFriendly: updated.gifFamilyFriendly,
      gifAutoPlay: updated.gifAutoPlay,
    });
    try {
      await updateChatPreferencesApi(updated);
      toast.success('Chat settings saved');
    } catch (err) {
      toast.error("We couldn't save your chat settings. Please try again.");
    }
  };

  const handleSelectDefaultWallpaper = async (wallpaperId) => {
    const updated = { ...chatPrefs, defaultWallpaper: wallpaperId };
    setChatPrefs(updated);
    useAuthStore.getState().updateUser({ defaultWallpaper: wallpaperId });

    // Update active conversation in store immediately if one is open
    const { activeConversationId, setConversationWallpaper } = useChatStore.getState();
    if (activeConversationId) {
      setConversationWallpaper(activeConversationId, wallpaperId);
      setWallpaperApi(activeConversationId, wallpaperId).catch(() => {});
    }

    try {
      await updateChatPreferencesApi(updated);
      const wpObj = OCEAN_WALLPAPERS.find((w) => w.id === wallpaperId);
      const name = wpObj ? wpObj.name : 'Custom wallpaper';
      toast.success(`Wallpaper set to ${name}! 🌊`);
    } catch (err) {
      toast.error('Failed to update default wallpaper');
    }
  };

  const handleCustomWallpaperUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    try {
      setUploadingWallpaper(true);
      const res = await uploadFileApi(file);
      const customUrl = res.data?.url || res.data?.file?.url;
      if (res.success && customUrl) {
        await handleSelectDefaultWallpaper(customUrl);
        toast.success('Custom wallpaper uploaded and applied! 🖼️');
      } else {
        throw new Error(res.message || 'Failed to retrieve image URL');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to upload custom wallpaper');
    } finally {
      setUploadingWallpaper(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleApplyToAllChats = async () => {
    const targetWp = chatPrefs.defaultWallpaper || 'default';
    try {
      setApplyingToAll(true);
      const { conversations, setConversationWallpaper } = useChatStore.getState();
      if (!conversations || conversations.length === 0) {
        toast.success('Default wallpaper saved! 🌊');
        return;
      }
      conversations.forEach((c) => {
        setConversationWallpaper(c._id, targetWp);
        setWallpaperApi(c._id, targetWp).catch(() => {});
      });
      toast.success(`Applied wallpaper to all ${conversations.length} conversations! 🌊`);
    } catch (err) {
      toast.error('Failed to apply wallpaper to all chats');
    } finally {
      setApplyingToAll(false);
    }
  };

  const handleUnblock = async (userId) => {
    try {
      await unblockUserApi(userId);
      setBlockedUsers((prev) => prev.filter((b) => (b.blocked?._id || b.blocked) !== userId));
      toast.success('User unblocked');
    } catch (err) {
      toast.error('Failed to unblock user');
    }
  };

  const handleClearAllChats = async () => {
    const confirmation = window.prompt('Type CLEAR to confirm clearing messages in all chats:');
    if (confirmation !== 'CLEAR') return;
    try {
      await clearAllChatsApi();
      toast.success('All chat messages cleared from your view');
      window.location.reload();
    } catch (err) {
      toast.error('Failed to clear all chats');
    }
  };

  const handleDeleteAllChats = async () => {
    const confirmation = window.prompt('Type DELETE to confirm deleting all direct chats from your list:');
    if (confirmation !== 'DELETE') return;
    try {
      await deleteAllChatsApi();
      toast.success('All direct chats deleted from your list');
      window.location.reload();
    } catch (err) {
      toast.error('Failed to delete chats');
    }
  };

  const handleArchiveAllChats = async () => {
    if (!window.confirm('Archive all active chats?')) return;
    try {
      await archiveAllChatsApi();
      toast.success('All chats archived');
      window.location.reload();
    } catch (err) {
      toast.error('Failed to archive chats');
    }
  };

  const SECTION_TITLES = {
    privacy: 'Privacy',
    notifications: 'Notifications',
    chats: 'Chats & Wallpapers',
    ai: 'AI Features',
    devices: 'Devices & Sessions',
    blocked: 'Blocked Contacts',
  };

  const selectSection = (tabId) => {
    setActiveTab(tabId);
    setMobileInDetail(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-deep-900/60 md:backdrop-blur-sm p-0 md:p-4 animate-fade-in select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full md:max-w-4xl h-[100dvh] md:h-[640px] md:max-h-[calc(100dvh-2rem)] bg-surface rounded-none md:rounded-3xl shadow-2xl border-0 md:border border-border-main flex flex-col animate-scale-in overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 md:px-6 py-3 border-b border-border-main shrink-0 safe-top">
          <div className="flex items-center gap-2 min-w-0">
            {mobileInDetail && (
              <button
                type="button"
                onClick={() => setMobileInDetail(false)}
                aria-label="Back to settings"
                className="md:hidden min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-full hover:bg-surface-alt text-text-primary transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <h2 className="text-lg font-heading font-bold text-text-primary truncate">
              {mobileInDetail ? SECTION_TITLES[activeTab] || 'Settings' : 'Settings'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full hover:bg-surface-alt text-text-muted hover:text-text-primary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Layout */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Settings Navigation Tabs (Full-screen list on mobile, left sidebar on >=768px) */}
          <div
            className={`w-full md:w-64 shrink-0 bg-surface-alt/40 md:border-r border-border-main p-3 md:p-2 space-y-1.5 md:space-y-1 overflow-y-auto safe-bottom ${
              mobileInDetail ? 'hidden md:block' : 'block'
            }`}
          >
            <button
              type="button"
              onClick={() => selectSection('privacy')}
              className={`w-full min-h-[48px] md:min-h-[40px] flex items-center justify-between gap-2.5 px-3 py-2.5 md:py-2 rounded-xl text-sm md:text-xs font-semibold transition-colors ${
                activeTab === 'privacy'
                  ? 'bg-brand-50 text-brand-700 shadow-xs'
                  : 'text-text-secondary hover:bg-surface-alt'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Shield className="w-4 h-4 shrink-0" />
                <span className="truncate">Privacy</span>
              </div>
              <ChevronRight className="w-4 h-4 text-text-muted md:hidden shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => selectSection('notifications')}
              className={`w-full min-h-[48px] md:min-h-[40px] flex items-center justify-between gap-2.5 px-3 py-2.5 md:py-2 rounded-xl text-sm md:text-xs font-semibold transition-colors ${
                activeTab === 'notifications'
                  ? 'bg-brand-50 text-brand-700 shadow-xs'
                  : 'text-text-secondary hover:bg-surface-alt'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Bell className="w-4 h-4 shrink-0" />
                <span className="truncate">Notifications</span>
              </div>
              <ChevronRight className="w-4 h-4 text-text-muted md:hidden shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => selectSection('chats')}
              className={`w-full min-h-[48px] md:min-h-[40px] flex items-center justify-between gap-2.5 px-3 py-2.5 md:py-2 rounded-xl text-sm md:text-xs font-semibold transition-colors ${
                activeTab === 'chats'
                  ? 'bg-brand-50 text-brand-700 shadow-xs'
                  : 'text-text-secondary hover:bg-surface-alt'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span className="truncate">Chats & Wallpapers</span>
              </div>
              <ChevronRight className="w-4 h-4 text-text-muted md:hidden shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => selectSection('ai')}
              className={`w-full min-h-[48px] md:min-h-[40px] flex items-center justify-between px-3 py-2.5 md:py-2 rounded-xl text-sm md:text-xs font-semibold transition-colors ${
                activeTab === 'ai'
                  ? 'bg-brand-50 text-brand-700 shadow-xs'
                  : 'text-text-secondary hover:bg-surface-alt'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="w-4 h-4 text-brand-500 shrink-0" />
                <span className="truncate">AI Features</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {aiSettings?.enabled && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                )}
                <ChevronRight className="w-4 h-4 text-text-muted md:hidden" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => selectSection('devices')}
              className={`w-full min-h-[48px] md:min-h-[40px] flex items-center justify-between gap-2.5 px-3 py-2.5 md:py-2 rounded-xl text-sm md:text-xs font-semibold transition-colors ${
                activeTab === 'devices'
                  ? 'bg-brand-50 text-brand-700 shadow-xs'
                  : 'text-text-secondary hover:bg-surface-alt'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span className="truncate">Devices & Sessions</span>
              </div>
              <ChevronRight className="w-4 h-4 text-text-muted md:hidden shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => selectSection('blocked')}
              className={`w-full min-h-[48px] md:min-h-[40px] flex items-center justify-between gap-2.5 px-3 py-2.5 md:py-2 rounded-xl text-sm md:text-xs font-semibold transition-colors ${
                activeTab === 'blocked'
                  ? 'bg-brand-50 text-brand-700 shadow-xs'
                  : 'text-text-secondary hover:bg-surface-alt'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <UserX className="w-4 h-4 shrink-0" />
                <span className="truncate">Blocked Contacts</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {blockedUsers.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-status-danger/10 text-status-danger text-[10px] font-bold">
                    {blockedUsers.length}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-text-muted md:hidden" />
              </div>
            </button>
          </div>

          {/* Settings Tab Content */}
          <div
            className={`flex-1 min-w-0 p-4 md:p-6 overflow-y-auto safe-bottom ${
              mobileInDetail ? 'block' : 'hidden md:block'
            }`}
          >
            {loading ? (
              <div className="flex items-center justify-center py-16 text-xs text-text-muted gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-brand-500" />
                <span>Loading preferences...</span>
              </div>
            ) : (
              <>
                {/* 1. PRIVACY TAB */}
                {activeTab === 'privacy' && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-bold text-text-primary">Who can see my personal info</h4>
                      <p className="text-xs text-text-muted">Control your visibility across the ConnectX directory</p>
                    </div>

                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                        <div>
                          <p className="text-xs font-semibold text-text-primary">Last seen</p>
                          <span className="text-[11px] text-text-muted">Who can see when you were last active</span>
                        </div>
                        <select
                          value={privacy.lastSeen}
                          onChange={(e) => handleSavePrivacy({ ...privacy, lastSeen: e.target.value })}
                          className="text-xs bg-surface border border-border-main rounded-xl px-2.5 py-1.5 text-text-primary font-medium focus:outline-none focus:border-brand-500 cursor-pointer"
                        >
                          <option value="everyone">Everyone</option>
                          <option value="contacts">My Contacts</option>
                          <option value="nobody">Nobody</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                        <div>
                          <p className="text-xs font-semibold text-text-primary">Online status</p>
                          <span className="text-[11px] text-text-muted">Who can see when you're online</span>
                        </div>
                        <select
                          value={privacy.online}
                          onChange={(e) => handleSavePrivacy({ ...privacy, online: e.target.value })}
                          className="text-xs bg-surface border border-border-main rounded-xl px-2.5 py-1.5 text-text-primary font-medium focus:outline-none focus:border-brand-500 cursor-pointer"
                        >
                          <option value="everyone">Everyone</option>
                          <option value="sameAsLastSeen">Same as last seen</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                        <div>
                          <p className="text-xs font-semibold text-text-primary">Profile photo</p>
                          <span className="text-[11px] text-text-muted">Who can see your avatar</span>
                        </div>
                        <select
                          value={privacy.profilePhoto}
                          onChange={(e) => handleSavePrivacy({ ...privacy, profilePhoto: e.target.value })}
                          className="text-xs bg-surface border border-border-main rounded-xl px-2.5 py-1.5 text-text-primary font-medium focus:outline-none focus:border-brand-500 cursor-pointer"
                        >
                          <option value="everyone">Everyone</option>
                          <option value="contacts">My Contacts</option>
                          <option value="nobody">Nobody</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                        <div>
                          <p className="text-xs font-semibold text-text-primary">Read receipts</p>
                          <span className="text-[11px] text-text-muted">If turned off, you won't send or see read receipts</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={privacy.readReceipts}
                          onChange={(e) => handleSavePrivacy({ ...privacy, readReceipts: e.target.checked })}
                          className="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 cursor-pointer"
                        />
                      </div>

                      {/* Data Portability (Download My Data) */}
                      <div className="pt-2">
                        <div className="p-3.5 rounded-2xl bg-surface-alt border border-border-main space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="p-2 rounded-xl bg-brand-50 text-brand-600">
                                <Download className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-text-primary">Download My Data</p>
                                <span className="text-[11px] text-text-muted">Export your profile, contacts, chat metadata, and messages as a ZIP archive</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleExportData}
                              disabled={isExportingData}
                              className="px-3 py-1.5 rounded-xl bg-surface border border-border-main hover:bg-surface-alt text-brand-600 text-xs font-semibold flex items-center gap-1.5 transition-colors flex-shrink-0 disabled:opacity-50"
                            >
                              {isExportingData ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-500" />
                                  <span>Exporting...</span>
                                </>
                              ) : (
                                <>
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Download ZIP</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Account Deletion (Danger Zone) */}
                      <div className="pt-1">
                        {user?.scheduledDeletionAt ? (
                          <div className="p-3.5 rounded-2xl border border-amber-300/80 bg-amber-50/60 space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                                  <AlertTriangle className="w-4 h-4" />
                                </div>
                                <div>
                                  <p className="text-xs font-bold text-amber-900">
                                    Account Scheduled for Deletion
                                  </p>
                                  <p className="text-[11px] text-amber-800/90">
                                    Scheduled on {new Date(user.scheduledDeletionAt).toLocaleDateString()}. You can cancel deletion anytime during the 14-day grace period.
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={handleCancelDeletion}
                                disabled={isCancellingDeletion}
                                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors flex-shrink-0 disabled:opacity-50"
                              >
                                {isCancellingDeletion ? 'Cancelling...' : 'Cancel Deletion'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="p-3.5 rounded-2xl border border-status-danger/30 bg-status-danger/5 space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-status-danger/10 text-status-danger">
                                  <Trash2 className="w-4 h-4" />
                                </div>
                                <div>
                                  <p className="text-xs font-semibold text-status-danger">Delete ConnectX Account</p>
                                  <span className="text-[11px] text-text-muted">Permanently delete your account. A 14-day grace period applies before data purge.</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setIsDeleteModalOpen(true)}
                                className="px-3 py-1.5 rounded-xl bg-status-danger/10 hover:bg-status-danger/20 text-status-danger text-xs font-semibold transition-colors flex-shrink-0"
                              >
                                Delete Account
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. NOTIFICATIONS TAB */}
                {activeTab === 'notifications' && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-bold text-text-primary">Notifications & Sounds</h4>
                      <p className="text-xs text-text-muted">Manage incoming alerts and message previews</p>
                    </div>

                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                        <div>
                          <p className="text-xs font-semibold text-text-primary">Message sounds</p>
                          <span className="text-[11px] text-text-muted">Play sound effects for incoming chats</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={notifications.sound}
                          onChange={(e) => handleSaveNotifications({ ...notifications, sound: e.target.checked })}
                          className="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 cursor-pointer"
                        />
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                        <div>
                          <p className="text-xs font-semibold text-text-primary">Message previews</p>
                          <span className="text-[11px] text-text-muted">Show sender and preview text in desktop alerts</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={notifications.messagePreview}
                          onChange={(e) => handleSaveNotifications({ ...notifications, messagePreview: e.target.checked })}
                          className="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 cursor-pointer"
                        />
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                        <div>
                          <p className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                            <span>Desktop notifications</span>
                            {isUpdatingPush && <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-500" />}
                          </p>
                          <span className="text-[11px] text-text-muted">Receive web push notifications even when ConnectX tab is closed</span>
                        </div>
                        <input
                          type="checkbox"
                          disabled={isUpdatingPush}
                          checked={notifications.desktop}
                          onChange={(e) => handleToggleDesktopNotifications(e.target.checked)}
                          className="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 cursor-pointer disabled:opacity-50"
                        />
                      </div>

                      <SoundSettingsPanel />
                    </div>
                  </div>
                )}

                {/* 3. CHATS TAB */}
                {activeTab === 'chats' && (() => {
                  const currentWp = chatPrefs.defaultWallpaper || 'default';
                  const isCustomWallpaper =
                    typeof currentWp === 'string' &&
                    (currentWp.startsWith('http') ||
                      currentWp.startsWith('/') ||
                      currentWp.startsWith('uploads') ||
                      currentWp.startsWith('data:') ||
                      currentWp.startsWith('blob:'));
                  const activeWallpaperObj = OCEAN_WALLPAPERS.find((w) => w.id === currentWp);
                  const activeWallpaperName = isCustomWallpaper ? 'Custom Image' : activeWallpaperObj?.name || 'ConnectX Default';

                  return (
                    <div className="space-y-5">
                      {/* A. CHAT WALLPAPER SECTION */}
                      <div className="space-y-3">
                        <div>
                          <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
                            <ImageIcon className="w-4 h-4 text-brand-600" />
                            <span>Chat Wallpaper</span>
                          </h4>
                          <p className="text-xs text-text-muted mt-0.5">
                            Choose a background for all your chats or upload a custom image
                          </p>
                        </div>

                        {/* Wallpaper Grid Swatches */}
                        <div className="grid grid-cols-4 gap-2.5 p-3 rounded-2xl bg-surface-alt border border-border-main">
                          {OCEAN_WALLPAPERS.map((wp) => {
                            const isSelected = !isCustomWallpaper && (chatPrefs.defaultWallpaper || 'default') === wp.id;
                            return (
                              <button
                                key={wp.id}
                                type="button"
                                onClick={() => handleSelectDefaultWallpaper(wp.id)}
                                className="relative flex flex-col items-center gap-1.5 p-1.5 rounded-xl hover:bg-surface transition-all group text-left"
                              >
                                <div
                                  className={`w-full aspect-[4/3] rounded-xl border-2 transition-all flex items-center justify-center shadow-xs overflow-hidden ${
                                    isSelected
                                      ? 'border-brand-500 scale-105 shadow-brand ring-2 ring-brand-300'
                                      : 'border-border-main group-hover:border-brand-300'
                                  }`}
                                  style={{ backgroundColor: wp.preview }}
                                >
                                  {isSelected && (
                                    <div className="p-1 rounded-full bg-brand-500 text-white shadow-sm">
                                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                                    </div>
                                  )}
                                </div>
                                <span
                                  className={`text-[10px] font-semibold truncate max-w-full text-center ${
                                    isSelected ? 'text-brand-700 font-bold' : 'text-text-secondary'
                                  }`}
                                >
                                  {wp.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Custom Image Upload & Actions */}
                        <div className="flex items-center gap-2 pt-1">
                          <label className="flex-1 flex items-center justify-center gap-2 p-2.5 rounded-xl border-2 border-dashed border-border-main hover:border-brand-400 bg-surface-alt/60 cursor-pointer transition-colors">
                            <Upload className="w-4 h-4 text-brand-500" />
                            <span className="text-xs font-semibold text-text-primary">
                              {uploadingWallpaper ? 'Uploading Image...' : isCustomWallpaper ? 'Change Custom Wallpaper' : 'Upload Custom Image'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleCustomWallpaperUpload}
                              disabled={uploadingWallpaper}
                              className="hidden"
                            />
                          </label>

                          {isCustomWallpaper && (
                            <button
                              type="button"
                              onClick={() => handleSelectDefaultWallpaper('default')}
                              className="px-3 py-2.5 rounded-xl border border-border-main text-xs font-semibold text-text-secondary hover:bg-surface-alt transition-colors"
                            >
                              Reset
                            </button>
                          )}
                        </div>

                        {/* Current Status Bar & Apply to all */}
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-brand-50/60 border border-brand-200/80 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-brand-500" />
                            <span className="text-[11px] text-text-secondary">
                              Active: <strong className="text-brand-800 font-bold">{activeWallpaperName}</strong>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleApplyToAllChats}
                            disabled={applyingToAll}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold text-[11px] shadow-xs transition-all disabled:opacity-50"
                          >
                            {applyingToAll ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                            <span>Apply to all chats</span>
                          </button>
                        </div>
                      </div>

                      {/* B. CHAT PREFERENCES SECTION */}
                      <div className="pt-4 border-t border-border-main space-y-3">
                        <div>
                          <h4 className="text-sm font-bold text-text-primary">Chat Preferences</h4>
                          <p className="text-xs text-text-muted">Composer behavior and account-wide chat actions</p>
                        </div>

                        <div className="space-y-3 pt-1">
                          <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                            <div>
                              <p className="text-xs font-semibold text-text-primary">Enter is send</p>
                              <span className="text-[11px] text-text-muted">Pressing Enter will send message instead of new line</span>
                            </div>
                            <input
                              type="checkbox"
                              checked={chatPrefs.enterIsSend}
                              onChange={(e) => handleSaveChatPrefs({ ...chatPrefs, enterIsSend: e.target.checked })}
                              className="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 cursor-pointer"
                            />
                          </div>

                          <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                            <div>
                              <p className="text-xs font-semibold text-text-primary">Keep chats archived</p>
                              <span className="text-[11px] text-text-muted">Archived chats remain archived when a new message arrives</span>
                            </div>
                            <input
                              type="checkbox"
                              checked={chatPrefs.keepChatsArchived}
                              onChange={(e) => handleSaveChatPrefs({ ...chatPrefs, keepChatsArchived: e.target.checked })}
                              className="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 cursor-pointer"
                            />
                          </div>

                          <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                            <div>
                              <p className="text-xs font-semibold text-text-primary">Rich link previews</p>
                              <span className="text-[11px] text-text-muted">Show preview cards for web links you send and receive</span>
                            </div>
                            <input
                              type="checkbox"
                              checked={chatPrefs.linkPreviews}
                              onChange={(e) => handleSaveChatPrefs({ ...chatPrefs, linkPreviews: e.target.checked })}
                              className="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 cursor-pointer"
                            />
                          </div>

                          <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                            <div>
                              <p className="text-xs font-semibold text-text-primary">{t('gifs.familyFriendly')}</p>
                              <span className="text-[11px] text-text-muted">{t('gifs.familyFriendlyDesc')}</span>
                            </div>
                            <input
                              type="checkbox"
                              checked={chatPrefs.gifFamilyFriendly !== false}
                              onChange={(e) => handleSaveChatPrefs({ ...chatPrefs, gifFamilyFriendly: e.target.checked })}
                              className="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 cursor-pointer"
                            />
                          </div>

                          <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main">
                            <div>
                              <p className="text-xs font-semibold text-text-primary">{t('gifs.autoPlay')}</p>
                              <span className="text-[11px] text-text-muted">{t('gifs.autoPlayDesc')}</span>
                            </div>
                            <input
                              type="checkbox"
                              checked={chatPrefs.gifAutoPlay !== false}
                              onChange={(e) => handleSaveChatPrefs({ ...chatPrefs, gifAutoPlay: e.target.checked })}
                              className="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>

                      {/* C. CHAT MANAGEMENT ACTIONS */}
                      <div className="pt-4 border-t border-border-main space-y-2">
                        <h5 className="text-xs font-bold text-text-muted uppercase">Chat Management</h5>

                        <div className="flex items-center justify-between p-3 rounded-2xl border border-border-main hover:bg-surface-alt transition-colors">
                          <div>
                            <p className="text-xs font-semibold text-text-primary">Archive all chats</p>
                            <span className="text-[11px] text-text-muted">Move all active conversations to your archived list</span>
                          </div>
                          <button
                            type="button"
                            onClick={handleArchiveAllChats}
                            className="px-3 py-1.5 rounded-xl border border-border-main text-xs font-semibold text-text-secondary hover:bg-surface"
                          >
                            Archive all
                          </button>
                        </div>

                        <div className="flex items-center justify-between p-3 rounded-2xl border border-status-danger/30 bg-status-danger/5">
                          <div>
                            <p className="text-xs font-semibold text-status-danger">Clear all messages</p>
                            <span className="text-[11px] text-text-muted">Clear all messages across all chats for your view</span>
                          </div>
                          <button
                            type="button"
                            onClick={handleClearAllChats}
                            className="px-3 py-1.5 rounded-xl bg-status-danger/10 hover:bg-status-danger/20 text-xs font-semibold text-status-danger"
                          >
                            Clear all
                          </button>
                        </div>

                        <div className="flex items-center justify-between p-3 rounded-2xl border border-status-danger/30 bg-status-danger/5">
                          <div>
                            <p className="text-xs font-semibold text-status-danger">Delete all chats</p>
                            <span className="text-[11px] text-text-muted">Remove all direct chats from your conversations list</span>
                          </div>
                          <button
                            type="button"
                            onClick={handleDeleteAllChats}
                            className="px-3 py-1.5 rounded-xl bg-status-danger text-white text-xs font-semibold hover:opacity-95"
                          >
                            Delete all
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* 4. AI FEATURES TAB */}
                {activeTab === 'ai' && (
                  <div className="space-y-5">
                    {/* Master AI Toggle Card */}
                    <div className="p-4 rounded-xl bg-gradient-to-r from-surface-alt via-surface to-brand-50/40 border border-border-main space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-600 shrink-0">
                            <Sparkles className="w-5 h-5 text-brand-500" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-text-primary">ConnectX AI Assistant</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  aiSettings?.enabled
                                    ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                                    : 'bg-gray-200 text-gray-600'
                                }`}
                              >
                                {aiSettings?.enabled ? 'Active' : 'Disabled'}
                              </span>
                            </div>
                            <p className="text-[11px] text-text-muted mt-0.5">
                              Master control for translation, smart replies, audio summaries, and reminders
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isUpdatingAi}
                          onClick={async () => {
                            const next = !aiSettings?.enabled;
                            const res = await updateAiSettings({ enabled: next });
                            if (res.success) {
                              toast.success(next ? 'AI features enabled! ✨' : 'AI features disabled.');
                            }
                          }}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            aiSettings?.enabled ? 'bg-brand-500' : 'bg-gray-300'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              aiSettings?.enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                      <p className="text-[11px] text-text-secondary leading-relaxed border-t border-border-main/50 pt-2">
                        When enabled, relevant message snippets are processed by Google Gemini. You can customize individual features below.
                      </p>
                    </div>

                    {aiSettings?.enabled ? (
                      <div className="space-y-4">
                        {/* Default Translation Language */}
                        <div className="p-4 rounded-xl bg-surface-alt border border-border-main space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-text-primary flex items-center gap-2">
                              <Globe className="w-4 h-4 text-brand-500" />
                              Preferred Language for Translation
                            </label>
                            <span className="text-[10px] text-text-muted">Auto-translation target</span>
                          </div>
                          <select
                            value={aiSettings?.defaultLanguage || 'gu'}
                            disabled={isUpdatingAi}
                            onChange={async (e) => {
                              const lang = e.target.value;
                              const res = await updateAiSettings({ defaultLanguage: lang });
                              if (res.success) toast.success('Translation language updated');
                            }}
                            className="w-full text-xs bg-surface border border-border-main rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-brand-500 cursor-pointer"
                          >
                            {languages.map((l) => (
                              <option key={l.code} value={l.code}>
                                {l.name} ({l.englishName})
                              </option>
                            ))}
                          </select>
                          <p className="text-[11px] text-text-muted">
                            Incoming messages in other languages will be translated into this language.
                          </p>
                        </div>

                        {/* Reminder Timezone */}
                        <div className="p-4 rounded-xl bg-surface-alt border border-border-main space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-text-primary flex items-center gap-2">
                              <Clock className="w-4 h-4 text-brand-500" />
                              Reminder Timezone
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const sysTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                                updateAiSettings({ reminderTimezone: sysTz });
                                toast.success(`Set timezone to ${sysTz}`);
                              }}
                              className="text-[11px] text-brand-600 hover:underline font-medium"
                            >
                              Use System Timezone
                            </button>
                          </div>
                          <input
                            type="text"
                            value={aiSettings?.reminderTimezone || 'Asia/Kolkata'}
                            disabled={isUpdatingAi}
                            onChange={(e) => updateAiSettings({ reminderTimezone: e.target.value })}
                            className="w-full text-xs bg-surface border border-border-main rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-brand-500 font-mono"
                            placeholder="e.g. Asia/Kolkata, America/New_York"
                          />
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {['Asia/Kolkata', 'America/New_York', 'Europe/London', 'Asia/Dubai'].map((tz) => (
                              <button
                                key={tz}
                                type="button"
                                onClick={() => {
                                  updateAiSettings({ reminderTimezone: tz });
                                  toast.success(`Timezone set to ${tz}`);
                                }}
                                className={`px-2 py-1 rounded-lg text-[10px] font-medium border transition-colors ${
                                  aiSettings?.reminderTimezone === tz
                                    ? 'bg-brand-50 text-brand-700 border-brand-300'
                                    : 'bg-surface text-text-secondary border-border-main hover:bg-surface-alt'
                                }`}
                              >
                                {tz}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Smart Replies Toggle */}
                        <div className="p-4 rounded-xl bg-surface-alt border border-border-main flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-surface border border-border-main flex items-center justify-center text-brand-500 shrink-0">
                              <MessageSquare className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-xs font-semibold text-text-primary block">Smart Reply Suggestions</span>
                              <p className="text-[11px] text-text-muted">
                                Shows 3 short suggested replies above composer in direct chats
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isUpdatingAi}
                            onClick={async () => {
                              const res = await updateAiSettings({ smartReplies: !aiSettings?.smartReplies });
                              if (res.success) toast.success('Smart replies preference saved.');
                            }}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                              aiSettings?.smartReplies ? 'bg-brand-500' : 'bg-gray-300'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                aiSettings?.smartReplies ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        {/* Where your data goes Card */}
                        <div className="p-4 rounded-xl bg-brand-50/50 border border-brand-200 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h5 className="text-xs font-bold text-brand-900 flex items-center gap-1.5">
                              <ShieldCheck className="w-4 h-4 text-brand-600" />
                              Where your data goes
                            </h5>
                            {providers?.policies?.gemini && (
                              <a
                                href={providers.policies.gemini}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] text-brand-600 font-semibold hover:underline inline-flex items-center gap-1"
                              >
                                Google AI Policy <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <p className="text-[11px] text-text-secondary leading-relaxed">
                            AI features run server-side using Google Gemini API. Only necessary snippets (e.g. the message being translated or the voice note being transcribed) are submitted. ConnectX does not share your private chats with third parties.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-8 rounded-xl bg-surface-alt border border-dashed border-border-main text-center space-y-3">
                        <div className="w-12 h-12 rounded-full bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600 mx-auto">
                          <Sparkles className="w-6 h-6 text-brand-500" />
                        </div>
                        <h4 className="text-sm font-bold text-text-primary">ConnectX AI is currently disabled</h4>
                        <p className="text-xs text-text-muted max-w-sm mx-auto">
                          Turn on AI to enable live translation in 16 languages, smart reply suggestions, audio summaries, and smart reminders.
                        </p>
                        <button
                          type="button"
                          onClick={() => setIsOnboardingOpen(true)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-button bg-brand-gradient text-white text-xs font-bold shadow-brand hover:opacity-95 transition-all"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Explore & Enable AI
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. DEVICES & ACTIVE SESSIONS TAB */}
                {activeTab === 'devices' && (
                  <div className="space-y-5">
                    <div>
                      <h4 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-brand-500" />
                        <span>Active Devices & Sessions</span>
                      </h4>
                      <p className="text-xs text-text-muted mt-0.5">
                        Manage all browsers and devices currently signed in to your ConnectX account. You can log out from any unfamiliar device instantly.
                      </p>
                    </div>

                    {loadingSessions ? (
                      <div className="py-12 flex flex-col items-center justify-center text-xs text-text-muted">
                        <Loader2 className="w-5 h-5 animate-spin text-brand-500 mb-2" />
                        <span>Loading active sessions...</span>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Current Device Session */}
                        {(() => {
                          const currentSession = sessions.find((s) => s.isCurrent);
                          return (
                            <div className="p-4 rounded-2xl bg-brand-50/60 border border-brand-200/80 shadow-xs space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-brand-700 uppercase tracking-wide px-2 py-0.5 rounded-full bg-brand-100/80 border border-brand-200">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                  This Device (Current Session)
                                </span>
                                <span className="text-[11px] font-medium text-emerald-600">Active Now</span>
                              </div>

                              <div className="flex items-center gap-3 pt-1">
                                <div className="p-2.5 rounded-xl bg-white shadow-subtle text-brand-600 border border-brand-100">
                                  {currentSession?.deviceLabel?.toLowerCase().includes('mobile') ||
                                  currentSession?.deviceLabel?.toLowerCase().includes('android') ||
                                  currentSession?.deviceLabel?.toLowerCase().includes('iphone') ? (
                                    <Smartphone className="w-5 h-5" />
                                  ) : (
                                    <Laptop className="w-5 h-5" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-text-primary truncate">
                                    {currentSession?.deviceLabel || 'Current Browser'}
                                  </p>
                                  <p className="text-[11px] text-text-muted mt-0.5 flex items-center gap-1.5">
                                    <Globe className="w-3 h-3 text-text-muted" />
                                    <span>Approx. IP: {currentSession?.ipTruncated || '127.0.0.0/24'}</span>
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Other Sessions Section */}
                        {(() => {
                          const otherSessions = sessions.filter((s) => !s.isCurrent);
                          return (
                            <div className="space-y-3 pt-2">
                              <div className="flex items-center justify-between">
                                <h5 className="text-xs font-bold text-text-primary">
                                  Other Active Devices ({otherSessions.length})
                                </h5>

                                {otherSessions.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={handleRevokeAllOtherSessions}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-status-danger hover:underline"
                                  >
                                    <LogOut className="w-3 h-3" />
                                    <span>Log out all others</span>
                                  </button>
                                )}
                              </div>

                              {otherSessions.length === 0 ? (
                                <div className="p-6 rounded-2xl bg-surface-alt/40 border border-border-main text-center text-xs text-text-muted">
                                  No other devices signed in. Your account is only active on this device.
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {otherSessions.map((s) => (
                                    <div
                                      key={s.sid}
                                      className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main hover:border-brand-200 transition-all"
                                    >
                                      <div className="flex items-center gap-3 min-w-0 flex-1">
                                        <div className="p-2 rounded-xl bg-surface shadow-subtle text-text-secondary border border-border-main">
                                          {s.deviceLabel?.toLowerCase().includes('mobile') ||
                                          s.deviceLabel?.toLowerCase().includes('android') ||
                                          s.deviceLabel?.toLowerCase().includes('iphone') ? (
                                            <Smartphone className="w-4 h-4" />
                                          ) : (
                                            <Laptop className="w-4 h-4" />
                                          )}
                                        </div>

                                        <div className="truncate">
                                          <p className="text-xs font-semibold text-text-primary truncate">
                                            {s.deviceLabel || 'Unknown Browser'}
                                          </p>
                                          <div className="flex items-center gap-2 text-[10px] text-text-muted mt-0.5">
                                            <span>IP: {s.ipTruncated || 'Unknown'}</span>
                                            <span>•</span>
                                            <span>
                                              Active{' '}
                                              {s.lastActiveAt
                                                ? new Date(s.lastActiveAt).toLocaleDateString()
                                                : 'Recently'}
                                            </span>
                                          </div>
                                        </div>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => handleRevokeSession(s.sid)}
                                        className="ml-2 px-3 py-1.5 rounded-xl bg-status-danger/10 hover:bg-status-danger/20 text-xs font-semibold text-status-danger transition-colors flex-shrink-0"
                                      >
                                        Log out
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. BLOCKED CONTACTS TAB */}
                {activeTab === 'blocked' && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-bold text-text-primary">Blocked Contacts</h4>
                      <p className="text-xs text-text-muted">
                        Blocked contacts cannot call you or send you messages. They won't see your presence or status.
                      </p>
                    </div>

                    <div className="space-y-2 pt-2">
                      {blockedUsers.length === 0 ? (
                        <div className="text-center py-12 text-xs text-text-muted">
                          No blocked contacts.
                        </div>
                      ) : (
                        blockedUsers.map((b) => {
                          const u = b.blocked || {};
                          return (
                            <div
                              key={b._id}
                              className="flex items-center justify-between p-3 rounded-2xl bg-surface-alt border border-border-main"
                            >
                              <div className="flex items-center gap-3">
                                <Avatar src={u.avatar} name={u.name || 'User'} id={u._id} size="sm" />
                                <div>
                                  <p className="text-xs font-semibold text-text-primary">{u.name || u.username}</p>
                                  <span className="text-[10px] text-text-muted">@{u.username}</span>
                                </div>
                              </div>

                              <button
                                onClick={() => handleUnblock(u._id)}
                                className="px-3 py-1 rounded-xl bg-surface border border-border-main text-xs font-semibold text-brand-600 hover:bg-brand-50"
                              >
                                Unblock
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <AiOnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
      />

      {/* Delete Account Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 md:backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md bg-surface rounded-3xl p-6 shadow-2xl border border-border-main space-y-4 animate-scale-in">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-status-danger/10 text-status-danger">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary">Delete ConnectX Account?</h3>
                <p className="text-xs text-text-muted">14-day grace period before permanent purge</p>
              </div>
            </div>

            <p className="text-xs text-text-secondary leading-relaxed bg-surface-alt p-3 rounded-xl border border-border-main">
              Scheduling deletion will log you out from other active sessions. You can log back in and cancel deletion anytime within the next <strong>14 days</strong>.
            </p>

            <form onSubmit={handleScheduleDeletion} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-text-secondary mb-1">
                  Reason for leaving (Optional)
                </label>
                <input
                  type="text"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="e.g. Switching to another app, taking a break"
                  className="w-full text-xs bg-surface border border-border-main rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-text-secondary mb-1">
                  Confirm your password
                </label>
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full text-xs bg-surface border border-border-main rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-brand-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setDeletePassword('');
                    setDeleteReason('');
                  }}
                  className="px-4 py-2 rounded-xl bg-surface-alt hover:bg-border-main/50 text-xs font-semibold text-text-secondary transition-colors"
                >
                  Keep Account
                </button>
                <button
                  type="submit"
                  disabled={isDeletingAccount}
                  className="px-4 py-2 rounded-xl bg-status-danger hover:opacity-90 text-white text-xs font-semibold transition-all disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isDeletingAccount && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Schedule Deletion</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

