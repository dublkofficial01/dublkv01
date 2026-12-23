'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import PricingModal from '@/components/payment/PricingModal';
import DataFreeNoticeModal from '@/components/ui/DataFreeNoticeModal';
import MediaCommunity from '@/components/ui/MediaCommunity';
import usePlayback from '@/components/membership/usePlayback';
import {QUOTA_MESSAGE} from '@/lib/plans';
import StreamVersionButtons from '@/components/stream/StreamVersionButtons';
import { containsUsableStream, unwrapStreams } from '@/lib/streamChannels';

interface StreamServer {
  url?: string;
  embed_code?: string;
  input_type?: 'embed' | 'url';
  name?: string;
  label?: string;
  enabled?: boolean;
}

interface WatchClientProps {
  movie: {
    id: string;
    title: string;
    slug: string;
    // Legacy columns
    server1_url: string | null;
    server2_url: string | null;
    // Server columns
    free_servers: StreamServer[] | null;
    vip_servers: StreamServer[] | null;
    poster_url: string | null;
    backdrop_url: string | null;
    rating: number;
    release_year: number | null;
    runtime: number | null;
    genres: string[];
  };
  isFreeMode: boolean;
}

function extractSrcFromEmbed(input: string): string {
  if (!input) return '';
  const str = input.trim();
  if (str.toLowerCase().includes('<iframe')) {
    const match = str.match(/src=["']([^"']+)["']/i);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  return str;
}

function getEmbedUrl(server: StreamServer | null): string {
  if (!server) return '';
  const rawInput = server.input_type === 'url' ? server.url || server.embed_code || '' : server.embed_code || server.url || '';
  const url = extractSrcFromEmbed(rawInput);
  if (!url) return '';

  if (url.includes('drive.google.com') && url.includes('/preview')) return url;
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (fileMatch) return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  const idMatch = url.match(/drive\.google\.com.*[?&]id=([^&]+)/);
  if (idMatch) return `https://drive.google.com/file/d/${idMatch[1]}/preview`;

  return url;
}

export default function WatchClient({ movie, isFreeMode }: WatchClientProps) {
  const { user, openAuthModal, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const playback = usePlayback();

  const [activeServerIdx, setActiveServerIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [showPricing, setShowPricing] = useState(false);
  const [hasVipAccess, setHasVipAccess] = useState(false);
  const [showDataFreeNotice, setShowDataFreeNotice] = useState(false);
  const playerContainerRef = useRef<HTMLDivElement>(null);

  // Notice pop-up for signed-in users on Data Free mode
  useEffect(() => {
    if (!isFreeMode && user) {
      const hasSeen = sessionStorage.getItem('hasSeenDataFreeNotice');
      if (!hasSeen) {
        setShowDataFreeNotice(true);
      }
    }
  }, [isFreeMode, user]);

  const handleCloseDataFreeNotice = () => {
    sessionStorage.setItem('hasSeenDataFreeNotice', 'true');
    setShowDataFreeNotice(false);
  };

  // Check VIP access for current user
  useEffect(() => {
    async function checkAccess() {
      if (!user) {
        setHasVipAccess(false);
        return;
      }
      try {
        const supabase = createClient();
        const { data: profile } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', user.id)
          .single();

        if (profile?.is_admin) {
          setHasVipAccess(true);
          return;
        }

        const { data: purchases } = await supabase
          .from('purchases')
          .select('type, movie_id, status')
          .eq('user_id', user.id)
          .eq('status', 'verified');

        if (purchases && purchases.length > 0) {
          const hasFull = purchases.some((p: any) => p.type === 'full');
          const hasSingle = purchases.some((p: any) => p.type === 'single' && p.movie_id === movie.id);
          if (hasFull || hasSingle) {
            setHasVipAccess(true);
            return;
          }
        }
        setHasVipAccess(false);
      } catch {
        setHasVipAccess(false);
      }
    }
    checkAccess();
  }, [user, movie.id]);

  // Display only configured and enabled versions. Legacy URL columns still work.
  // If a signed-in user selects a mode with no VIP versions, retain the free versions.
  const displayServers: StreamServer[] = (() => {
    const freeList = unwrapStreams<StreamServer>(movie.free_servers);
    const vipList = unwrapStreams<StreamServer>(movie.vip_servers);
    const free = freeList.filter(containsUsableStream);
    if (!isFreeMode) {
      const vip = vipList.filter(containsUsableStream);
      if (vip.length > 0) return vip;
    }
    if (freeList.length > 0) return free;
    const legacy: StreamServer[] = [];
    if (movie.server1_url?.trim()) legacy.push({ url: movie.server1_url, name: 'SERVER 1' });
    if (movie.server2_url?.trim()) legacy.push({ url: movie.server2_url, name: 'SERVER 2' });
    return legacy;
  })();

  useEffect(() => {
    setActiveServerIdx(0);
    setIsPlaying(false);
    setIframeLoaded(false);
    playback.reset();
  }, [movie.id, isFreeMode, playback.reset]);

  // Auth check for VIP mode
  useEffect(() => {
    if (isFreeMode) return;
    if (authLoading) return;
    if (!user) {
      router.replace(`/movies/${movie.slug}`);
    }
  }, [isFreeMode, user, authLoading, movie.slug, router]);

  const selectedIndex = activeServerIdx < displayServers.length ? activeServerIdx : 0;
  const currentServer = displayServers[selectedIndex];
  const embedUrl = currentServer ? getEmbedUrl(currentServer) : null;
  const start=(idx:number)=>{setIsPlaying(true);playback.play({id:movie.id,version:idx,mode:isFreeMode?"free":"vip"});};

  const titleInitials = movie.title
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .substring(0, 4);

  const movieCodeLabel = `${titleInitials} (${movie.release_year || 'MOVIE'})`;

  const handleServerSwitch = (idx: number) => {
    if (idx === selectedIndex && playback.url) return;
    setActiveServerIdx(idx);
    start(idx);
    setIframeLoaded(false);
  };

  const handleUpgradeVip = () => {
    if (!user) {
      openAuthModal(() => {});
      return;
    }
    setShowPricing(true);
  };

  return (
    <div className="pt-20 sm:pt-24 pb-20 min-h-screen bg-dark-950 text-white page-enter">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* Main Grid: PC (2 columns: Player Left, Controls Right), Mobile (Stacked) */}
        <div className="flex flex-col gap-4 items-stretch">

          {/* LEFT: Video Player Screen */}
          <div className="w-full flex flex-col gap-4">

            <div
              ref={playerContainerRef}
              className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/10 group"
            >
              {/* Overlay: Top Left Title Badge */}
              <div className="absolute top-4 left-4 z-20 pointer-events-none">
                <span className="text-sm sm:text-base font-bold tracking-wider text-white text-shadow drop-shadow-md">
                  {movieCodeLabel}
                </span>
              </div>

              {/* Player / Iframe */}
              {isPlaying && playback.url ? (
                <iframe
                  key={`${movie.id}-${selectedIndex}-${embedUrl}`}
                  src={playback.url}
                  title={`${movie.title} streaming player`}
                  className="w-full h-full border-0 relative z-10"
                  allowFullScreen
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  onLoad={() => setIframeLoaded(true)}
                />
              ) : (
                /* Poster / Play Overlay Screen */
                <div
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-cover bg-center cursor-pointer"
                  style={{
                    backgroundImage: `linear-gradient(to bottom, rgba(10,10,12,0.4), rgba(10,10,12,0.85)), url(${movie.backdrop_url || movie.poster_url || '/placeholder-backdrop.jpg'})`
                  }}
                  onClick={() => { if (embedUrl) start(selectedIndex); }}
                >
                  {/* Purple Circle Play Button */}
                  <div className="flex flex-col items-center gap-2 group/play hover:scale-110 transition-transform duration-300">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-500 to-purple-500 flex items-center justify-center shadow-2xl shadow-purple-500/40 border border-purple-400/30">
                      <svg className="w-8 h-8 sm:w-10 sm:h-10 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                    <span className="text-sm font-semibold text-white/90 group-hover/play:text-white">{playback.loading ? 'Authorizing…' : embedUrl ? 'Play Movie' : 'Not available yet'}</span>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* RIGHT: Controls (Server Selector) */}
          <div className="w-full flex flex-col gap-4">

            {playback.error&&<div role="alert" className="text-amber-300 text-sm">{playback.error}</div>}
            {(playback.access==='preview'||playback.access==='blocked')&&<div role="alert" className="bg-violet-950/50 border border-violet-500/40 rounded-xl p-4 text-sm">{QUOTA_MESSAGE} {playback.access==='preview'&&' • First five minutes preview.'} <Link className="text-violet-300 underline" href="/membership">Get premium membership today</Link></div>}
            <StreamVersionButtons versions={displayServers} activeIndex={selectedIndex} onSelect={handleServerSwitch} />

          </div>

        </div>

        {/* BOTTOM: MOVIE STATUS CARD */}
        <div className="winter-ice-panel relative w-full bg-dark-900/90 border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 sm:gap-5 shadow-xl">
          <div className="min-w-0">
            <span className="text-xs font-extrabold text-[#00ff73] tracking-widest uppercase block mb-1">
              FULL MOVIE STREAMING
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {movie.title}
            </h2>
          </div>

          <div className="flex items-center justify-center">
            
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={`/download/movies/${movie.slug}`}
              className="relative inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-white text-xs sm:text-sm tracking-wide transition-all duration-300 bg-gradient-to-r from-[#FF1E56] via-[#FF0055] to-[#E60067] hover:from-[#FF0040] hover:via-[#E6004C] hover:to-[#CC005B] shadow-[0_4px_20px_rgba(255,30,86,0.35)] hover:shadow-[0_6px_25px_rgba(255,30,86,0.5)] hover:-translate-y-0.5 active:scale-[0.97] group"
            >
              <svg className="w-4 h-4 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Download</span>
            </Link>
          </div>
        </div>

        <MediaCommunity media={movie.id} sharePath={"/movies/"+movie.slug} />
        <DataFreeNoticeModal
          isOpen={showDataFreeNotice}
          onClose={handleCloseDataFreeNotice}
        />

      </div>
    </div>
  );
}
