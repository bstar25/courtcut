import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
  try {
    const teamId = new URL(request.url).searchParams.get('teamId');

    let players: any[] = [];
    let games: any[] = [];

    if (teamId) {
      const [{ data: roster, error: playersError }, { data: teamGames, error: gamesError }] =
        await Promise.all([
          supabaseAdmin
            .from('players')
            .select('*')
            .eq('team_id', teamId)
            .order('jersey_number', { ascending: true }),
          supabaseAdmin
            .from('games')
            .select('*')
            .eq('team_id', teamId)
            .order('game_date', { ascending: false }),
        ]);

      if (playersError) throw playersError;
      if (gamesError) throw gamesError;

      players = roster || [];
      games = teamGames || [];
    }

    if (!teamId || games.length === 0) {
      const { data: allGames, error: allGamesError } = await supabaseAdmin
        .from('games')
        .select('*')
        .order('created_at', { ascending: false });

      if (allGamesError) throw allGamesError;
      games = allGames || [];
    }

    return NextResponse.json({ players, games });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'digest' in error &&
      (error as { digest?: string }).digest === 'NEXT_PRERENDER_INTERRUPTED'
    ) {
      throw error;
    }
    console.error('Team load error:', error);
    return NextResponse.json({ error: 'Failed to load team' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { teamId, fullName, jerseyNumber } = await request.json();

    if (!teamId || !fullName?.trim() || !jerseyNumber?.trim()) {
      return NextResponse.json(
        { error: 'teamId, fullName, and jerseyNumber are required' },
        { status: 400 }
      );
    }

    const { data: player, error } = await supabaseAdmin
      .from('players')
      .insert({
        team_id: teamId,
        full_name: fullName.trim(),
        jersey_number: jerseyNumber.trim(),
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(player);
  } catch (error) {
    console.error('Add player error:', error);
    return NextResponse.json({ error: 'Failed to add player' }, { status: 500 });
  }
}
