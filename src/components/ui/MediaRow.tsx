'use client';

import Link from 'next/link';
import MovieCard from './MovieCard';
import TVSeriesCard from './TVSeriesCard';

export interface MediaItem {
  id: string;
  slug: string;
  title: string;
  poster_url: string | null;
  backdrop_url?: string | null;
  rating: number;
  release_year: number | null;
  genres: string[];
  free_servers?: any;
}

interface MediaRowProps {
  title: string;
  items: MediaItem[];
  icon?: string;
  viewAll?: string;
  viewLabel?: string;
}

export default function MediaRow({ title, items, icon, viewAll, viewLabel }: MediaRowProps) {
  if (!items?.length) return null;
  return <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
    <div className="flex items-center gap-3 mb-4"><span className="text-xl">{icon}</span><h2 className="text-lg sm:text-xl font-display font-bold text-white">{title}</h2><div className="h-[2px] flex-1 max-w-[100px] bg-gradient-to-r from-brand-500/50 to-transparent"/><span className="text-xs text-dark-500">{items.length}</span></div>
    <div className="space-y-4 lg:grid lg:grid-cols-7 lg:gap-4 lg:space-y-0">
      {Array.from({length:Math.ceil(items.length/7)},(_,i)=> <div key={i} className="flex gap-3 overflow-x-auto scrollbar-hide snap-x lg:contents pb-2">
        {items.slice(i*7,i*7+7).map(item=><div key={item.id} className="w-[160px] shrink-0 snap-start lg:w-auto lg:min-w-0">{item.free_servers?.is_tv ? <TVSeriesCard series={item} fill /> : <MovieCard movie={item} fill />}</div>)}
      </div>)}
    </div>
    {viewAll && <div className="flex justify-end mt-4"><Link href={viewAll} className="text-sm font-medium text-brand-300 hover:text-white hover:underline">{viewLabel || 'View all'} →</Link></div>}
  </section>;
}
