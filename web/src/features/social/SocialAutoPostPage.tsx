import React, { useEffect, useState, useRef } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import type {
  BusinessMediaAsset,
  SocialAutoPostSettings,
  SocialImageSource,
  SocialOAuthConnection,
  SocialPlatform,
  SocialPost,
  SocialPostFrequency,
} from '../../types';
import {
  addBusinessMediaAsset,
  buildMetaOAuthUrl,
  connectSocialPlatform,
  deleteBusinessMediaAsset,
  deleteSocialPost,
  disconnectSocialPlatform,
  generateAndPreviewSocialPost,
  getBusinessMediaAssets,
  getSocialAutoPostSettings,
  getSocialConnections,
  getSocialPosts,
  publishSocialPostNow,
  retryFailedSocialPost,
  saveSocialAutoPostSettings,
  scheduleSocialPost,
} from '../../lib/socialAutopost';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  Instagram,
  Facebook,
  Layers,
  Loader2,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  Bookmark,
  Link2,
  Unlink,
  Zap,
  Globe,
  ThumbsUp,
} from 'lucide-react';

type ActiveTab = 'STUDIO' | 'SETTINGS' | 'LIBRARY' | 'QUEUE';

export const SocialAutoPostPage: React.FC = () => {
  const { currentBusiness, searchKeywords, syncedReviews } = useBusiness();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<ActiveTab>('STUDIO');
  const [loading, setLoading] = useState(true);

  const [connections, setConnections] = useState<SocialOAuthConnection[]>([]);
  const [socialSettings, setSocialSettings] = useState<SocialAutoPostSettings | null>(null);
  const [mediaAssets, setMediaAssets] = useState<BusinessMediaAsset[]>([]);
  const [posts, setPosts] = useState<SocialPost[]>([]);

  // Studio state
  const [draftPost, setDraftPost] = useState<SocialPost | null>(null);
  const [previewPlatform, setPreviewPlatform] = useState<'INSTAGRAM' | 'FACEBOOK'>('INSTAGRAM');
  const [targetPlatform, setTargetPlatform] = useState<SocialPlatform | 'BOTH'>('BOTH');
  const [captionInput, setCaptionInput] = useState('');
  const [hashtagsInput, setHashtagsInput] = useState('');
  const [scheduleDateTime, setScheduleDateTime] = useState(() => {
    const d = new Date();
    d.setHours(18, 0, 0, 0);
    if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 16);
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);

  // Settings helper state
  const [newHighlight, setNewHighlight] = useState('');
  const [newHashtag, setNewHashtag] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Media upload state
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCategory, setPhotoCategory] = useState('Signature Highlight');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Queue filter & retry state
  const [queueFilter, setQueueFilter] = useState<'ALL' | 'SCHEDULED' | 'PUBLISHED' | 'FAILED'>('ALL');
  const [retryingPostId, setRetryingPostId] = useState<string | null>(null);
  const [connectingPlatform, setConnectingPlatform] = useState<SocialPlatform | null>(null);

  useEffect(() => {
    if (!currentBusiness) return;
    let active = true;
    setLoading(true);
    Promise.all([
      getSocialConnections(currentBusiness.id),
      getSocialAutoPostSettings(currentBusiness.id, currentBusiness.category),
      getBusinessMediaAssets(currentBusiness.id),
      getSocialPosts(currentBusiness.id),
    ])
      .then(([conns, setts, assets, postList]) => {
        if (!active) return;
        setConnections(conns);
        setSocialSettings(setts);
        setMediaAssets(assets);
        setPosts(postList);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentBusiness?.id]);

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
        <p className="text-xs text-slate-500 mt-1">Select or create a business first to manage Social Auto-Posting.</p>
      </div>
    );
  }

  const igConn = connections.find(c => c.platform === 'INSTAGRAM');
  const fbConn = connections.find(c => c.platform === 'FACEBOOK');
  const igConnected = igConn?.connectionStatus === 'CONNECTED';
  const fbConnected = fbConn?.connectionStatus === 'CONNECTED';

  const topKeywords = searchKeywords
    .filter(k => k.isTargetRanking)
    .map(k => k.keyword);
  const top5StarReview = syncedReviews.find(r => r.starRating === 5)?.comment;

  const handleConnectPlatform = async (platform: SocialPlatform) => {
    setConnectingPlatform(platform);
    try {
      const slugHandle = currentBusiness.slug.replace(/[^a-z0-9]/gi, '').toLowerCase();
      const conn = await connectSocialPlatform(currentBusiness.id, platform, {
        pageName: currentBusiness.name,
        igUsername: `@${slugHandle}.official`,
      });
      setConnections(prev => [conn, ...prev.filter(c => c.platform !== platform)]);
      showToast(
        `${platform === 'INSTAGRAM' ? 'Instagram Business' : 'Facebook Page'} connected for ${currentBusiness.name}!`,
        'success'
      );
    } catch {
      showToast(`Failed to connect ${platform}.`, 'error');
    } finally {
      setConnectingPlatform(null);
    }
  };

  const handleDisconnectPlatform = async (platform: SocialPlatform) => {
    await disconnectSocialPlatform(currentBusiness.id, platform);
    setConnections(prev =>
      prev.map(c => (c.platform === platform ? { ...c, connectionStatus: 'DISCONNECTED' } : c))
    );
    showToast(`${platform === 'INSTAGRAM' ? 'Instagram' : 'Facebook'} disconnected.`, 'info');
  };

  const handleGenerateDraft = async () => {
    if (!socialSettings) return;
    setIsGenerating(true);
    try {
      const generated = await generateAndPreviewSocialPost({
        business: currentBusiness,
        settings: socialSettings,
        keywords: topKeywords,
        topReviewText: top5StarReview,
        platform: targetPlatform,
      });
      setDraftPost(generated);
      setCaptionInput(generated.caption);
      setHashtagsInput(generated.hashtags.join(' '));
      showToast(`Generated a fresh ${currentBusiness.category.toLowerCase()} post for today!`, 'success');
    } catch {
      showToast('Could not generate post draft. Please retry.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const parseHashtags = (raw: string): string[] =>
    raw
      .split(/[\s,]+/)
      .map(t => t.trim())
      .filter(Boolean)
      .map(t => (t.startsWith('#') ? t : `#${t}`));

  const buildCurrentDraftPayload = (): SocialPost | null => {
    if (!draftPost) return null;
    return {
      ...draftPost,
      platform: targetPlatform,
      caption: captionInput.trim(),
      hashtags: parseHashtags(hashtagsInput),
    };
  };

  const handleScheduleToday = async () => {
    const payload = buildCurrentDraftPayload();
    if (!payload) return;
    setIsScheduling(true);
    try {
      const iso = scheduleDateTime ? new Date(scheduleDateTime).toISOString() : new Date(Date.now() + 3600000).toISOString();
      const saved = await scheduleSocialPost(payload, iso);
      setPosts(prev => [saved, ...prev.filter(p => p.id !== saved.id)]);
      showToast('Post scheduled in your Publishing Queue!', 'success');
      setActiveTab('QUEUE');
    } catch {
      showToast('Failed to schedule post.', 'error');
    } finally {
      setIsScheduling(false);
    }
  };

  const handlePublishNow = async () => {
    const payload = buildCurrentDraftPayload();
    if (!payload) return;
    if (!igConnected && !fbConnected) {
      showToast('Please connect Instagram Business or Facebook Page before publishing.', 'warning');
      return;
    }
    setIsPublishing(true);
    try {
      const published = await publishSocialPostNow(payload);
      setPosts(prev => [published, ...prev.filter(p => p.id !== published.id)]);
      if (published.status === 'PUBLISHED') {
        showToast('Post published live to your connected social channel(s)!', 'success');
      } else {
        showToast(published.errorMessage || 'Publishing failed — check Queue to retry.', 'error');
      }
      setActiveTab('QUEUE');
    } catch {
      showToast('Failed to publish post.', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!socialSettings) return;
    setIsSavingSettings(true);
    try {
      const saved = await saveSocialAutoPostSettings(socialSettings);
      setSocialSettings(saved);
      showToast('Daily Auto-Post schedule & category settings saved!', 'success');
    } catch {
      showToast('Failed to save settings.', 'error');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleAddHighlight = () => {
    const val = newHighlight.trim();
    if (!val || !socialSettings) return;
    if (socialSettings.menuOrServiceHighlights.includes(val)) {
      setNewHighlight('');
      return;
    }
    setSocialSettings({
      ...socialSettings,
      menuOrServiceHighlights: [...socialSettings.menuOrServiceHighlights, val],
    });
    setNewHighlight('');
  };

  const handleRemoveHighlight = (item: string) => {
    if (!socialSettings) return;
    setSocialSettings({
      ...socialSettings,
      menuOrServiceHighlights: socialSettings.menuOrServiceHighlights.filter(h => h !== item),
    });
  };

  const handleAddCustomHashtag = () => {
    const cleaned = newHashtag.trim().replace(/\s+/g, '');
    if (!cleaned || !socialSettings) return;
    const tag = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    if (!socialSettings.customHashtags.includes(tag)) {
      setSocialSettings({
        ...socialSettings,
        customHashtags: [...socialSettings.customHashtags, tag],
      });
    }
    setNewHashtag('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('File read failed'));
        reader.readAsDataURL(file);
      });
      const added = await addBusinessMediaAsset(currentBusiness.id, {
        title: photoTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
        publicUrl: dataUrl,
        categoryTag: photoCategory,
        file,
      });
      setMediaAssets(prev => [added, ...prev]);
      setPhotoTitle('');
      showToast(`Uploaded "${added.title}" to your Business Photo Library!`, 'success');
    } catch {
      showToast('Failed to upload photo.', 'error');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddPhotoByUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoUrlInput.trim()) {
      showToast('Please enter a valid image URL or upload a file.', 'warning');
      return;
    }
    setUploadingPhoto(true);
    try {
      const added = await addBusinessMediaAsset(currentBusiness.id, {
        title: photoTitle.trim() || `${currentBusiness.name} Photo`,
        publicUrl: photoUrlInput.trim(),
        categoryTag: photoCategory,
      });
      setMediaAssets(prev => [added, ...prev]);
      setPhotoTitle('');
      setPhotoUrlInput('');
      showToast(`Added "${added.title}" to your Business Photo Library!`, 'success');
    } catch {
      showToast('Failed to add photo.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    await deleteBusinessMediaAsset(currentBusiness.id, assetId);
    setMediaAssets(prev => prev.filter(a => a.id !== assetId));
    showToast('Photo removed from library.', 'info');
  };

  const handleRetryPost = async (postId: string) => {
    setRetryingPostId(postId);
    try {
      const retried = await retryFailedSocialPost(currentBusiness.id, postId);
      setPosts(prev => prev.map(p => (p.id === postId ? retried : p)));
      showToast('Retry succeeded — post is now published!', 'success');
    } catch {
      showToast('Retry failed. Please check your Meta connection.', 'error');
    } finally {
      setRetryingPostId(null);
    }
  };

  const handleDeletePost = async (postId: string) => {
    await deleteSocialPost(currentBusiness.id, postId);
    setPosts(prev => prev.filter(p => p.id !== postId));
    showToast('Post deleted from queue.', 'info');
  };

  const scheduledCount = posts.filter(p => p.status === 'SCHEDULED').length;
  const publishedCount = posts.filter(p => p.status === 'PUBLISHED').length;
  const failedCount = posts.filter(p => p.status === 'FAILED').length;

  const filteredPosts = posts.filter(p => queueFilter === 'ALL' || p.status === queueFilter);

  const metaOAuthUrl = buildMetaOAuthUrl(currentBusiness.id);

  const getTokenDaysLeft = (expiresAt?: string) => {
    if (!expiresAt) return null;
    const diff = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86400000);
    return diff;
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-fuchsia-950 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white shadow-xl shadow-indigo-100/60 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-1.5 bg-fuchsia-500/20 border border-fuchsia-400/40 px-3 py-1 rounded-full text-xs font-bold text-fuchsia-200">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Daily AI Social Media Auto-Pilot</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight">
            Instagram & Facebook Auto-Post Hub
          </h1>
          <p className="text-indigo-200 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Automatically craft category-tailored visuals, local SEO captions, and hashtags for{' '}
            <strong className="text-white">{currentBusiness.name}</strong> ({currentBusiness.category}) and publish daily on autopilot.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl px-3.5 py-2 text-xs">
            <div className="text-[10px] uppercase tracking-wider text-indigo-200 font-semibold">Auto-Pilot Status</div>
            <div className="font-black text-sm flex items-center space-x-1.5 mt-0.5">
              <span className={`w-2 h-2 rounded-full ${socialSettings?.enabled ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
              <span>{socialSettings?.enabled ? `Active • ${socialSettings.preferredPostTime}` : 'Paused'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab('STUDIO');
              handleGenerateDraft();
            }}
            disabled={isGenerating}
            className="bg-white text-indigo-950 hover:bg-indigo-50 font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-md transition flex items-center space-x-2 disabled:opacity-60"
          >
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-fuchsia-600" />}
            <span>Generate Today&apos;s Post</span>
          </button>
        </div>
      </div>

      {/* Connect Instagram Business & Facebook Page OAuth Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Instagram Business Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Instagram className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">Instagram Business</h2>
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    igConnected
                      ? 'bg-emerald-100 text-emerald-800'
                      : igConn?.connectionStatus === 'EXPIRED'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {igConn?.connectionStatus || 'DISCONNECTED'}
                </span>
              </div>
              {igConnected ? (
                <div className="text-xs text-slate-600 space-y-0.5">
                  <div className="font-semibold text-slate-800">{igConn?.igUsername || '@business.official'}</div>
                  <div className="text-[11px] text-slate-400">
                    Linked Page: {igConn?.pageName || currentBusiness.name}
                    {getTokenDaysLeft(igConn?.tokenExpiresAt) !== null && (
                      <span className="ml-2 text-emerald-600 font-semibold">
                        • Token healthy ({getTokenDaysLeft(igConn?.tokenExpiresAt)}d left)
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Link your Instagram Business or Creator account via Meta Graph OAuth for daily publishing.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2 self-end sm:self-center shrink-0">
            {igConnected ? (
              <button
                type="button"
                onClick={() => handleDisconnectPlatform('INSTAGRAM')}
                className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition flex items-center space-x-1"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={connectingPlatform === 'INSTAGRAM'}
                  onClick={() => handleConnectPlatform('INSTAGRAM')}
                  className="text-xs font-bold px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:opacity-95 text-white shadow-xs transition flex items-center space-x-1.5"
                >
                  {connectingPlatform === 'INSTAGRAM' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5" />
                  )}
                  <span>Connect IG</span>
                </button>
                <a
                  href={metaOAuthUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="Open Meta OAuth Dialog"
                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </>
            )}
          </div>
        </div>

        {/* Facebook Page Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Facebook className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">Facebook Page</h2>
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    fbConnected
                      ? 'bg-emerald-100 text-emerald-800'
                      : fbConn?.connectionStatus === 'EXPIRED'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {fbConn?.connectionStatus || 'DISCONNECTED'}
                </span>
              </div>
              {fbConnected ? (
                <div className="text-xs text-slate-600 space-y-0.5">
                  <div className="font-semibold text-slate-800">{fbConn?.pageName || currentBusiness.name}</div>
                  <div className="text-[11px] text-slate-400">
                    Page ID: {fbConn?.pageId || 'connected'}
                    {getTokenDaysLeft(fbConn?.tokenExpiresAt) !== null && (
                      <span className="ml-2 text-emerald-600 font-semibold">
                        • Token healthy ({getTokenDaysLeft(fbConn?.tokenExpiresAt)}d left)
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Connect your official Facebook Business Page to auto-publish daily photo updates & offers.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2 self-end sm:self-center shrink-0">
            {fbConnected ? (
              <button
                type="button"
                onClick={() => handleDisconnectPlatform('FACEBOOK')}
                className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition flex items-center space-x-1"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={connectingPlatform === 'FACEBOOK'}
                  onClick={() => handleConnectPlatform('FACEBOOK')}
                  className="text-xs font-bold px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition flex items-center space-x-1.5"
                >
                  {connectingPlatform === 'FACEBOOK' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5" />
                  )}
                  <span>Connect FB</span>
                </button>
                <a
                  href={metaOAuthUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="Open Meta OAuth Dialog"
                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
          {(
            [
              { id: 'STUDIO', label: 'AI Post Studio', icon: Sparkles },
              { id: 'SETTINGS', label: 'Schedule & Category Settings', icon: Clock },
              { id: 'LIBRARY', label: `Photo Library (${mediaAssets.length})`, icon: ImageIcon },
              { id: 'QUEUE', label: `Queue & History (${posts.length})`, icon: Calendar },
            ] as const
          ).map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg transition flex items-center space-x-1.5 ${
                  activeTab === tab.id
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.id === 'QUEUE' && failedCount > 0 && (
                  <span className="ml-1 bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                    {failedCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center space-x-3 text-[11px] font-semibold text-slate-500">
          <span className="text-emerald-600">Published: {publishedCount}</span>
          <span>•</span>
          <span className="text-indigo-600">Scheduled: {scheduledCount}</span>
          {failedCount > 0 && (
            <>
              <span>•</span>
              <span className="text-rose-600">Failed: {failedCount}</span>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-14 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading Social Auto-Post workspace...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: AI POST STUDIO */}
          {activeTab === 'STUDIO' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Controls & Caption Editor */}
              <div className="lg:col-span-6 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                        <Sparkles className="w-4 h-4 text-fuchsia-600" />
                        <span>AI Creative & Caption Composer</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Tailored to your <strong>{currentBusiness.category}</strong> menu/services & Google Maps SEO keywords.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateDraft}
                      disabled={isGenerating}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs transition flex items-center space-x-1.5 shrink-0 disabled:opacity-60"
                    >
                      {isGenerating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>{draftPost ? 'Regenerate Post' : "Generate Today's Post"}</span>
                    </button>
                  </div>

                  {/* Target Platform Selector */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Publish Destination</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'BOTH', label: 'IG + Facebook' },
                          { id: 'INSTAGRAM', label: 'Instagram Only' },
                          { id: 'FACEBOOK', label: 'Facebook Only' },
                        ] as const
                      ).map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setTargetPlatform(opt.id);
                            if (opt.id !== 'BOTH') setPreviewPlatform(opt.id);
                          }}
                          className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition ${
                            targetPlatform === opt.id
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {!draftPost ? (
                    <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center space-y-3 bg-slate-50/50">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-slate-800">Ready to Craft Today&apos;s Post</h3>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto">
                          Click &ldquo;Generate Today&apos;s Post&rdquo; to auto-generate a high-converting visual, caption, and local SEO hashtags for {currentBusiness.name}.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleGenerateDraft}
                        disabled={isGenerating}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs transition inline-flex items-center space-x-2"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>Generate Today&apos;s Post</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Image source badge & quick swap from Business Library */}
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                        <span className="text-[11px] font-bold text-slate-700 flex items-center space-x-1.5">
                          <Layers className="w-3.5 h-3.5 text-indigo-600" />
                          <span>
                            Visual Source:{' '}
                            <strong className="text-indigo-700">
                              {draftPost.imageSourceUsed === 'BUSINESS_LIBRARY'
                                ? 'My Uploaded Photo Library'
                                : 'Gemini / Imagen AI Visual'}
                            </strong>
                          </span>
                        </span>
                        {mediaAssets.length > 0 && (
                          <div className="flex items-center space-x-1">
                            {mediaAssets.slice(0, 3).map(asset => (
                              <button
                                key={asset.id}
                                type="button"
                                title={`Use photo: ${asset.title}`}
                                onClick={() =>
                                  setDraftPost({
                                    ...draftPost,
                                    imageUrl: asset.publicUrl,
                                    imageSourceUsed: 'BUSINESS_LIBRARY',
                                  })
                                }
                                className={`w-7 h-7 rounded-lg overflow-hidden border-2 transition ${
                                  draftPost.imageUrl === asset.publicUrl
                                    ? 'border-indigo-600 ring-2 ring-indigo-200'
                                    : 'border-white opacity-80 hover:opacity-100'
                                }`}
                              >
                                <img src={asset.publicUrl} alt={asset.title} className="w-full h-full object-cover" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {draftPost.imagePrompt && (
                        <div className="text-[11px] bg-indigo-50/60 border border-indigo-100 rounded-xl p-2.5 text-indigo-900">
                          <span className="font-bold">AI Image Prompt: </span>
                          <span className="italic">{draftPost.imagePrompt}</span>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Editable Caption</label>
                        <textarea
                          rows={5}
                          value={captionInput}
                          onChange={e => setCaptionInput(e.target.value)}
                          className="w-full text-xs sm:text-sm border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium leading-relaxed"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Hashtags (SEO & Local Discovery)</label>
                        <input
                          type="text"
                          value={hashtagsInput}
                          onChange={e => setHashtagsInput(e.target.value)}
                          placeholder="#BestBiryani #LocalFavorite"
                          className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-semibold text-indigo-700"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Schedule Time</label>
                          <input
                            type="datetime-local"
                            value={scheduleDateTime}
                            onChange={e => setScheduleDateTime(e.target.value)}
                            className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-end space-x-2">
                          <button
                            type="button"
                            disabled={isScheduling}
                            onClick={handleScheduleToday}
                            className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-1.5 disabled:opacity-50"
                          >
                            {isScheduling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Calendar className="w-3.5 h-3.5" />}
                            <span>Schedule for Today</span>
                          </button>
                          <button
                            type="button"
                            disabled={isPublishing}
                            onClick={handlePublishNow}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5 disabled:opacity-50"
                          >
                            {isPublishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                            <span>Publish Now</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Realistic Instagram & Facebook Visual Mockup Preview */}
              <div className="lg:col-span-6">
                <div className="bg-slate-100 rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Live Social Feed Mockup
                    </span>
                    <div className="flex bg-white p-0.5 rounded-xl border border-slate-200 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setPreviewPlatform('INSTAGRAM')}
                        className={`px-3 py-1 rounded-lg flex items-center space-x-1 transition ${
                          previewPlatform === 'INSTAGRAM'
                            ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        <Instagram className="w-3.5 h-3.5" />
                        <span>Instagram</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewPlatform('FACEBOOK')}
                        className={`px-3 py-1 rounded-lg flex items-center space-x-1 transition ${
                          previewPlatform === 'FACEBOOK' ? 'bg-blue-600 text-white' : 'text-slate-600'
                        }`}
                      >
                        <Facebook className="w-3.5 h-3.5" />
                        <span>Facebook</span>
                      </button>
                    </div>
                  </div>

                  {previewPlatform === 'INSTAGRAM' ? (
                    /* Instagram Card Mockup */
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-md mx-auto overflow-hidden">
                      <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-slate-100">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 p-[2px]">
                            <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-[11px] font-black text-indigo-700">
                              {currentBusiness.name.slice(0, 2).toUpperCase()}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900">
                              {igConn?.igUsername?.replace(/^@/, '') || `${currentBusiness.slug}.official`}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {currentBusiness.address ? currentBusiness.address.split(',')[0] : currentBusiness.name}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                          Auto-Post Preview
                        </span>
                      </div>

                      <div className="aspect-square bg-slate-900 relative overflow-hidden">
                        <img
                          src={
                            draftPost?.imageUrl ||
                            mediaAssets[0]?.publicUrl ||
                            'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&auto=format&fit=crop&q=85'
                          }
                          alt="Instagram preview"
                          className="w-full h-full object-cover"
                        />
                        {!draftPost && (
                          <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center p-6 text-center">
                            <span className="text-xs font-bold text-white bg-black/50 backdrop-blur-xs px-3 py-1.5 rounded-full">
                              Click &ldquo;Generate Today&apos;s Post&rdquo; for AI visual & caption
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between text-slate-800">
                          <div className="flex items-center space-x-3.5">
                            <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
                            <MessageCircle className="w-5 h-5" />
                            <Share2 className="w-5 h-5" />
                          </div>
                          <Bookmark className="w-5 h-5" />
                        </div>
                        <div className="text-[11px] font-bold text-slate-900">128 likes</div>
                        <div className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                          <span className="font-bold mr-1.5">
                            {igConn?.igUsername?.replace(/^@/, '') || currentBusiness.slug}
                          </span>
                          {captionInput ||
                            `Spotlight today at ${currentBusiness.name}! Visit us today to experience our signature specialties.`}
                        </div>
                        <div className="text-[11px] font-semibold text-indigo-600 break-words">
                          {hashtagsInput || `#${currentBusiness.name.replace(/[^a-zA-Z0-9]/g, '')} #LocalFavorite`}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Facebook Page Post Mockup */
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-md mx-auto overflow-hidden">
                      <div className="p-3.5 flex items-center space-x-2.5">
                        <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-black">
                          {currentBusiness.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {fbConn?.pageName || currentBusiness.name}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center space-x-1">
                            <span>Scheduled via ReviewFlow</span>
                            <span>•</span>
                            <Globe className="w-2.5 h-2.5" />
                          </div>
                        </div>
                      </div>

                      <div className="px-3.5 pb-3 text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                        {captionInput ||
                          `Spotlight today at ${currentBusiness.name}! Visit us today to experience our signature specialties.`}
                        <div className="text-[11px] font-semibold text-blue-600 mt-1.5 break-words">
                          {hashtagsInput || `#${currentBusiness.name.replace(/[^a-zA-Z0-9]/g, '')} #LocalFavorite`}
                        </div>
                      </div>

                      <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
                        <img
                          src={
                            draftPost?.imageUrl ||
                            mediaAssets[0]?.publicUrl ||
                            'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&auto=format&fit=crop&q=85'
                          }
                          alt="Facebook preview"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="px-3.5 py-2.5 border-t border-slate-100 flex items-center justify-around text-xs font-semibold text-slate-600">
                        <span className="flex items-center space-x-1.5">
                          <ThumbsUp className="w-4 h-4 text-blue-600" />
                          <span>Like</span>
                        </span>
                        <span className="flex items-center space-x-1.5">
                          <MessageCircle className="w-4 h-4" />
                          <span>Comment</span>
                        </span>
                        <span className="flex items-center space-x-1.5">
                          <Share2 className="w-4 h-4" />
                          <span>Share</span>
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DAILY AUTO-POST SCHEDULE & CATEGORY SETTINGS */}
          {activeTab === 'SETTINGS' && socialSettings && (
            <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                    <Zap className="w-4 h-4 text-indigo-600" />
                    <span>Daily Auto-Post Schedule & Category Personalization</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Control when and how ReviewFlow creates & publishes daily Instagram and Facebook posts.
                  </p>
                </div>

                <label className="inline-flex items-center space-x-2.5 cursor-pointer bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl self-start sm:self-auto">
                  <input
                    type="checkbox"
                    checked={socialSettings.enabled}
                    onChange={e => setSocialSettings({ ...socialSettings, enabled: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    {socialSettings.enabled ? 'Daily Auto-Post Enabled' : 'Daily Auto-Post Paused'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Posting Frequency</label>
                  <select
                    value={socialSettings.postFrequency}
                    onChange={e =>
                      setSocialSettings({
                        ...socialSettings,
                        postFrequency: e.target.value as SocialPostFrequency,
                      })
                    }
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-semibold"
                  >
                    <option value="DAILY">Every Day (7 posts / week)</option>
                    <option value="ALTERNATE_DAYS">Alternate Days (3-4 posts / week)</option>
                    <option value="WEEKDAYS">Weekdays Only (Mon–Fri)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Preferred Posting Time</label>
                  <input
                    type="time"
                    value={socialSettings.preferredPostTime}
                    onChange={e =>
                      setSocialSettings({ ...socialSettings, preferredPostTime: e.target.value })
                    }
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Caption Language</label>
                  <select
                    value={socialSettings.captionLanguage}
                    onChange={e =>
                      setSocialSettings({
                        ...socialSettings,
                        captionLanguage: e.target.value as 'en' | 'hi' | 'hinglish',
                      })
                    }
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-semibold"
                  >
                    <option value="en">English (Global)</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="hinglish">Hinglish (Conversational)</option>
                  </select>
                </div>
              </div>

              {/* Image Source Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Post Visual Image Source</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        id: 'AI_GENERATED',
                        title: 'AI-Generated Visuals',
                        desc: 'Gemini/Imagen crafts category-specific editorial visuals daily',
                      },
                      {
                        id: 'BUSINESS_LIBRARY',
                        title: 'Business Photo Library',
                        desc: 'Rotates your real uploaded dish, store & service photos',
                      },
                      {
                        id: 'MIXED',
                        title: 'Smart Mixed Mode',
                        desc: 'Alternates your uploaded photos with fresh AI creatives',
                      },
                    ] as const
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setSocialSettings({
                          ...socialSettings,
                          imageSource: opt.id as SocialImageSource,
                        })
                      }
                      className={`text-left p-3.5 rounded-xl border transition ${
                        socialSettings.imageSource === opt.id
                          ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-200'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{opt.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Signature Dishes / Services Highlights */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">
                  Signature Dishes / Services Highlights ({currentBusiness.category})
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newHighlight}
                    onChange={e => setNewHighlight(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddHighlight();
                      }
                    }}
                    placeholder="e.g. Chicken Dum Biryani, Keratin Hair Spa, Weekend Staycation..."
                    className="flex-1 text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddHighlight}
                    className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {socialSettings.menuOrServiceHighlights.map(item => (
                    <span
                      key={item}
                      className="inline-flex items-center space-x-1.5 bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold px-2.5 py-1 rounded-lg"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveHighlight(item)}
                        className="text-indigo-400 hover:text-rose-600 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Custom Hashtags & Content Boosters */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">Always-Include Brand Hashtags</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newHashtag}
                      onChange={e => setNewHashtag(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomHashtag();
                        }
                      }}
                      placeholder="#YourCityFood #BrandName"
                      className="flex-1 text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomHashtag}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-2 rounded-xl"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {socialSettings.customHashtags.map(tag => (
                      <span
                        key={tag}
                        className="inline-flex items-center space-x-1 bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded-md"
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSocialSettings({
                              ...socialSettings,
                              customHashtags: socialSettings.customHashtags.filter(t => t !== tag),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 pt-1 text-xs">
                  <label className="flex items-start space-x-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={socialSettings.includeSeoKeywords}
                      onChange={e =>
                        setSocialSettings({ ...socialSettings, includeSeoKeywords: e.target.checked })
                      }
                      className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300"
                    />
                    <div>
                      <span className="font-bold text-slate-800">Weave Google Maps SEO Keywords</span>
                      <p className="text-[11px] text-slate-500">Pulls your top local search terms into captions & hashtags.</p>
                    </div>
                  </label>
                  <label className="flex items-start space-x-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={socialSettings.include5StarReviews}
                      onChange={e =>
                        setSocialSettings({ ...socialSettings, include5StarReviews: e.target.checked })
                      }
                      className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300"
                    />
                    <div>
                      <span className="font-bold text-slate-800">Feature 5★ Customer Review Quotes</span>
                      <p className="text-[11px] text-slate-500">Turns real happy customer reviews into social proof captions.</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-xs transition flex items-center space-x-1.5 disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingSettings ? 'Saving...' : 'Save Schedule & Settings'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: BUSINESS PHOTO LIBRARY */}
          {activeTab === 'LIBRARY' && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                    <Upload className="w-4 h-4 text-indigo-600" />
                    <span>Upload Real Business Photos</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload photos of your real dishes, interior, products, or team. Auto-Pilot will rotate the least-used photos with fresh AI captions.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Photo Title</label>
                    <input
                      type="text"
                      value={photoTitle}
                      onChange={e => setPhotoTitle(e.target.value)}
                      placeholder="e.g. Special Mutton Biryani"
                      className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Category Tag</label>
                    <select
                      value={photoCategory}
                      onChange={e => setPhotoCategory(e.target.value)}
                      className="w-full text-xs border border-slate-300 rounded-xl px-2.5 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                      <option>Signature Highlight</option>
                      <option>Ambiance</option>
                      <option>Team / Behind the Scenes</option>
                      <option>Weekend Special</option>
                    </select>
                  </div>
                  <form onSubmit={handleAddPhotoByUrl} className="md:col-span-5 flex gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Image URL (Optional)</label>
                      <input
                        type="url"
                        value={photoUrlInput}
                        onChange={e => setPhotoUrlInput(e.target.value)}
                        placeholder="https://..."
                        className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={uploadingPhoto}
                      className="self-end bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shrink-0"
                    >
                      Add URL
                    </button>
                  </form>
                  <div className="md:col-span-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-3 rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5"
                    >
                      {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      <span>Upload File</span>
                    </button>
                  </div>
                </div>
              </div>

              {mediaAssets.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
                  <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-700">No Photos Uploaded Yet</h3>
                  <p className="text-xs text-slate-400">Upload photos above to combine your real imagery with AI captions.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {mediaAssets.map(asset => (
                    <div
                      key={asset.id}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs group hover:shadow-md transition"
                    >
                      <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                        <img
                          src={asset.publicUrl}
                          alt={asset.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <span className="absolute top-2.5 left-2.5 bg-slate-900/75 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          {asset.categoryTag || 'General'}
                        </span>
                      </div>
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{asset.title}</div>
                          <div className="text-[11px] text-slate-400">Used in {asset.usageCount} post(s)</div>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (draftPost) {
                                setDraftPost({
                                  ...draftPost,
                                  imageUrl: asset.publicUrl,
                                  imageSourceUsed: 'BUSINESS_LIBRARY',
                                });
                              }
                              setActiveTab('STUDIO');
                              showToast(`Selected "${asset.title}" for Studio preview.`, 'info');
                            }}
                            className="text-[11px] font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg transition"
                          >
                            Use
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAsset(asset.id)}
                            title="Delete photo"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PUBLISHING QUEUE & HISTORY */}
          {activeTab === 'QUEUE' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex bg-slate-100 p-0.5 rounded-xl text-xs font-bold">
                  {(['ALL', 'SCHEDULED', 'PUBLISHED', 'FAILED'] as const).map(status => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setQueueFilter(status)}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        queueFilter === status
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {status === 'ALL'
                        ? `All (${posts.length})`
                        : status === 'SCHEDULED'
                        ? `Scheduled (${scheduledCount})`
                        : status === 'PUBLISHED'
                        ? `Published (${publishedCount})`
                        : `Failed (${failedCount})`}
                    </button>
                  ))}
                </div>
              </div>

              {filteredPosts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
                  <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-700">No Posts in This Filter</h3>
                  <p className="text-xs text-slate-400">Generate a post in AI Post Studio to schedule or publish now.</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredPosts.map(post => (
                    <div
                      key={post.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row gap-4 hover:shadow-md transition"
                    >
                      <img
                        src={post.imageUrl}
                        alt="Post thumbnail"
                        className="w-full sm:w-28 h-40 sm:h-28 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                                post.status === 'PUBLISHED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : post.status === 'SCHEDULED'
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : post.status === 'FAILED'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {post.status}
                            </span>
                            <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                              {post.platform === 'BOTH' ? 'Instagram + Facebook' : post.platform}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {post.publishedAt
                                ? `Published ${new Date(post.publishedAt).toLocaleString()}`
                                : post.scheduledFor
                                ? `Scheduled for ${new Date(post.scheduledFor).toLocaleString()}`
                                : new Date(post.createdAt).toLocaleString()}
                            </span>
                          </div>

                          <div className="flex items-center space-x-2">
                            {post.status === 'PUBLISHED' && post.externalPermalink && (
                              <a
                                href={post.externalPermalink}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 inline-flex items-center space-x-1"
                              >
                                <span>View Live</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {post.status === 'FAILED' && (
                              <button
                                type="button"
                                disabled={retryingPostId === post.id}
                                onClick={() => handleRetryPost(post.id)}
                                className="text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 rounded-lg transition flex items-center space-x-1 disabled:opacity-60"
                              >
                                {retryingPostId === post.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <RefreshCw className="w-3 h-3" />
                                )}
                                <span>1-Click Retry</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeletePost(post.id)}
                              title="Delete post"
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line line-clamp-3">
                          {post.caption}
                        </p>

                        {post.hashtags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {post.hashtags.map((tag, i) => (
                              <span key={i} className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {post.status === 'FAILED' && post.errorMessage && (
                          <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-start space-x-2 text-xs text-rose-800">
                            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold">Publish Error: </span>
                              <span>{post.errorMessage}</span>
                            </div>
                          </div>
                        )}

                        {post.status === 'PUBLISHED' && (
                          <div className="flex items-center space-x-1.5 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Delivered cleanly to connected Meta channel</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
