import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    const { teamId, title, clipIds } = await request.json();

    if (!teamId || !title?.trim() || !Array.isArray(clipIds) || clipIds.length === 0) {
      return NextResponse.json(
        { error: 'teamId, title, and clipIds are required' },
        { status: 400 }
      );
    }

    const { data: playlist, error } = await supabaseAdmin
      .from('playlists')
      .insert({
        team_id: teamId,
        title: title.trim(),
        clip_ids: clipIds,
        is_public: true,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(playlist);
  } catch (error) {
    console.error('Create playlist error:', error);
    return NextResponse.json({ error: 'Failed to create playlist' }, { status: 500 });
  }
}
