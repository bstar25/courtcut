import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
  try {
    const { data: club, error: clubError } = await supabaseAdmin
      .from('clubs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (clubError) throw clubError;

    if (!club) {
      return NextResponse.json({ club: null, teams: [] });
    }

    const { data: teams, error: teamsError } = await supabaseAdmin
      .from('teams')
      .select('*')
      .eq('club_id', club.id)
      .order('created_at', { ascending: true });

    if (teamsError) throw teamsError;

    return NextResponse.json({ club, teams: teams || [] });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 });
  }
}
