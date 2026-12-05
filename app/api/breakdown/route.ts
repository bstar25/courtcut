import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
  try {
    const gameId = new URL(request.url).searchParams.get('gameId');
    if (!gameId) {
      return NextResponse.json({ error: 'gameId is required' }, { status: 400 });
    }

    const { data: game, error: gameError } = await supabaseAdmin
      .from('games')
      .select('*, teams(id, name)')
      .eq('id', gameId)
      .maybeSingle();

    if (gameError) throw gameError;
    if (!game) {
      return NextResponse.json({ game: null, players: [], clips: [] });
    }

    if (typeof game.mux_playback_id === 'string') {
      game.mux_playback_id = game.mux_playback_id.trim();
    }
    if (typeof game.status === 'string') {
      game.status = game.status.trim();
    }

    const [{ data: players, error: playersError }, { data: clips, error: clipsError }] =
      await Promise.all([
        supabaseAdmin
          .from('players')
          .select('id, full_name, jersey_number')
          .eq('team_id', game.team_id)
          .order('jersey_number', { ascending: true }),
        supabaseAdmin
          .from('clips')
          .select('*')
          .eq('game_id', gameId)
          .order('start_time', { ascending: true }),
      ]);

    if (playersError) throw playersError;
    if (clipsError) throw clipsError;

    return NextResponse.json({
      game,
      players: players || [],
      clips: clips || [],
    });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'digest' in error &&
      (error as { digest?: string }).digest === 'NEXT_PRERENDER_INTERRUPTED'
    ) {
      throw error;
    }
    console.error('Breakdown load error:', error);
    return NextResponse.json({ error: 'Failed to load breakdown' }, { status: 500 });
  }
}
