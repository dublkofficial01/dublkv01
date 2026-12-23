import { createAdminClient } from '@/lib/supabase/admin';
import Link from 'next/link';
import HomeClient from '@/app/HomeClient';
import MovieRow from '@/components/ui/MovieRow';
import TVSeriesRow from '@/components/ui/TVSeriesRow';
import ComingSoonRow from '@/components/ui/ComingSoonRow';
import MediaRow from '@/components/ui/MediaRow';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function getMediaItems() {
  const supabase = createAdminClient();
  const { data: items, error } = await supabase
    .from('movies')
    .select('*')
    .eq('is_published', true);

  if (error) {
    console.error('Failed to fetch media:', error);
    return [];
  }

  // Sort by latest update timestamp (falling back to creation date)
  const sorted = [...(items || [])].sort((a, b) => {
    const timeA = new Date(a.updated_at || a.created_at).getTime();
    const timeB = new Date(b.updated_at || b.created_at).getTime();
    return timeB - timeA;
  });

  return sorted;
}

async function getComingSoonItems() {
  try {
    const supabase = createAdminClient();
    const { data: items, error } = await supabase
      .from('coming_soon')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return [];
    }

    return items || [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [allMedia, comingSoonItems] = await Promise.all([
    getMediaItems(),
    getComingSoonItems(),
  ]);

  // Separate Movies vs TV Series
  const movies = allMedia.filter(m => !m.free_servers?.is_tv);
  const tvSeries = allMedia.filter(m => m.free_servers?.is_tv);

  // Separate Coming Soon Movies vs TV Series
  const comingSoonMovies = comingSoonItems.filter(item => item.type !== 'tv');
  const comingSoonTVSeries = comingSoonItems.filter(item => item.type === 'tv');

  // 10 top-rated + 10 newest distinct movies with usable banners.
  const bannerCandidates = movies.filter(m => m.backdrop_url);
  const rated = [...bannerCandidates].sort((a,b) => (b.rating||0)-(a.rating||0)).slice(0,10);
  const latest = bannerCandidates.filter(m => !rated.some(r => r.id===m.id)).slice(0,10);
  const heroMovies = [...rated,...latest];
  const recentlyAddedMovies = movies.slice(0,14);
  const recentlyAddedTVSeries = tvSeries.slice(0,14);
  const comingSoonMoviesList = comingSoonMovies.slice(0,20);
  const comingSoonTVSeriesList = comingSoonTVSeries.slice(0,20);
  const topRatedMedia = [...movies].sort((a,b)=>(b.rating||0)-(a.rating||0)).slice(0,14);

  return (
    <div>
      {/* Hero Banner */}
      <HomeClient heroMovies={heroMovies} />

      {/* Rows in exact requested order */}
      <div className="relative z-10 space-y-8 sm:space-y-10 pb-16">
        <nav className="max-w-7xl mx-auto px-5 flex justify-center gap-3 sm:gap-5" aria-label="Browse library">
          {[['/movies','Movies','M3 6h18v14H3z M3 6l4-4 4 4 M13 6l4-4 4 4 M9 11l6 3-6 3z'],['/tv-series','TV Series','M3 7h18v13H3z M8 2l4 5 4-5']].map(([href,label,d]) => <Link key={href} href={href} className="inline-flex flex-1 sm:flex-none items-center justify-center gap-3 rounded-xl border border-violet-400/70 bg-violet-500/10 px-5 sm:px-10 py-3 sm:py-4 font-bold text-white shadow-[0_0_16px_rgba(139,92,246,0.24)] hover:bg-violet-500/25 transition"><svg className="w-6 h-6 text-violet-300" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinejoin="round" d={d}/></svg>{label}</Link>)}
        </nav>
        {/* 1 Recently added movies */}
        <MovieRow title="Recently Added Movies" movies={recentlyAddedMovies} icon="🎬" viewAll="/movies" viewLabel="See all movies" />

        {/* 2 Coming soon movies */}
        <ComingSoonRow title="Coming Soon Movies" comingSoonItems={comingSoonMoviesList} icon="⏳" />

        {/* 3 Recently added tv series */}
        <TVSeriesRow title="Recently Added TV Series" seriesList={recentlyAddedTVSeries} icon="📺" viewAll="/tv-series" viewLabel="View all TV series" />

        {/* 4 Coming soon tv series */}
        <ComingSoonRow title="Coming Soon TV Series" comingSoonItems={comingSoonTVSeriesList} icon="⏳" />

        {/* 5 Top rated ( film + tv series ) */}
        <MediaRow title="Top Rated Movies" items={topRatedMedia} icon="⭐" viewAll="/movies?sort=rating" viewLabel="View all top rated movies" />
      </div>
    </div>
  );
}
