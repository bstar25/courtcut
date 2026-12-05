import { NextResponse } from 'next/server';
import { createClient as createServerSupabase } from '@/utils/supabase/server';
import { createClient as createAdminSupabase } from '@supabase/supabase-js';

const supabaseAdmin = createAdminSupabase(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { clubName, teamName, season } = await request.json();

    if (!clubName?.trim() || !teamName?.trim()) {
      return NextResponse.json(
        { error: 'Club name and first team name are required' },
        { status: 400 }
      );
    }

    // 1. Create the Club (starts with a 14-day free trial)
    const { data: club, error: clubError } = await supabaseAdmin
      .from('clubs')
      .insert({
        name: clubName.trim(),
        subscription_status: 'trialing',
      })
      .select()
      .single();

    if (clubError) throw clubError;

    // 2. Assign the signed-up user as Club Admin
    const { error: memberError } = await supabaseAdmin.from('club_members').insert({
      club_id: club.id,
      user_id: user.id,
      role: 'admin',
    });

    if (memberError) throw memberError;

    // 3. Create their first Team (e.g., "17U Elite")
    const { error: teamError } = await supabaseAdmin.from('teams').insert({
      club_id: club.id,
      name: teamName.trim(),
      season: season?.trim() || '2026 Season',
    });

    if (teamError) throw teamError;

    return NextResponse.json({ success: true, clubId: club.id });
  } catch (error) {
    console.error('Onboarding error:', error);
    return NextResponse.json({ error: 'Failed to set up club' }, { status: 500 });
  }
}