import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ playlistId: string }> }
) {
  try {
    const { playlistId } = await params;

    const { data: playlist, error: playlistError } = await supabaseAdmin
      .from('playlists')
      .select('title, clip_ids, teams(name)')
      .eq('id', playlistId)
      .eq('is_public', true)
      .maybeSingle();

    if (playlistError) throw playlistError;
    if (!playlist) {
      return NextResponse.json({ title: null, teamName: '', clips: [] }, { status: 404 });
    }

    const teams = playlist.teams as { name?: string } | { name?: string }[] | null;
    const teamName = (Array.isArray(teams) ? teams[0]?.name : teams?.name) || 'Basketball Program';
    const clipIds: string[] = playlist.clip_ids || [];

    if (clipIds.length === 0) {
      return NextResponse.json({ title: playlist.title, teamName, clips: [] });
    }

    const { data: clipRows, error: clipsError } = await supabaseAdmin
      .from('clips')
      .select(
        'id, start_time, end_time, tags, notes, telestrator_data, games(opponent, game_date, mux_playback_id)'
      )
      .in('id', clipIds);

    if (clipsError) throw clipsError;

    const clips = clipIds
      .map((id) => clipRows?.find((clip) => clip.id === id))
      .filter(Boolean)
      .map((clip) => {
        const games = clip!.games as
          | { opponent: string; game_date: string; mux_playback_id: string }
          | { opponent: string; game_date: string; mux_playback_id: string }[]
          | null;
        const game = Array.isArray(games) ? games[0] : games;
        return {
          ...clip,
          games: game
            ? { ...game, mux_playback_id: game.mux_playback_id?.trim?.() ?? game.mux_playback_id }
            : game,
        };
      });

    return NextResponse.json({ title: playlist.title, teamName, clips });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'digest' in error &&
      (error as { digest?: string }).digest === 'NEXT_PRERENDER_INTERRUPTED'
    ) {
      throw error;
    }
    console.error('Share playlist error:', error);
    return NextResponse.json({ error: 'Failed to load playlist' }, { status: 500 });
  }
}
