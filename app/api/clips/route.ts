import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const UPDATABLE_FIELDS = [
  'tags',
  'player_ids',
  'shot_x',
  'shot_y',
  'shot_made',
  'telestrator_data',
  'notes',
] as const;

export async function POST(request: Request) {
  try {
    const { gameId, startTime, endTime, tags, playerIds } = await request.json();

    if (!gameId || startTime == null || endTime == null) {
      return NextResponse.json(
        { error: 'gameId, startTime, and endTime are required' },
        { status: 400 }
      );
    }

    const { data: clip, error } = await supabaseAdmin
      .from('clips')
      .insert({
        game_id: gameId,
        start_time: startTime,
        end_time: endTime,
        tags: tags || [],
        player_ids: playerIds || [],
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(clip);
  } catch (error) {
    console.error('Create clip error:', error);
    return NextResponse.json({ error: 'Failed to create clip' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, ...rest } = body;

    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    for (const field of UPDATABLE_FIELDS) {
      if (field in rest) updates[field] = rest[field];
    }

    const { data: clip, error } = await supabaseAdmin
      .from('clips')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(clip);
  } catch (error) {
    console.error('Update clip error:', error);
    return NextResponse.json({ error: 'Failed to update clip' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('clips').delete().eq('id', id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'digest' in error &&
      (error as { digest?: string }).digest === 'NEXT_PRERENDER_INTERRUPTED'
    ) {
      throw error;
    }
    console.error('Delete clip error:', error);
    return NextResponse.json({ error: 'Failed to delete clip' }, { status: 500 });
  }
}
