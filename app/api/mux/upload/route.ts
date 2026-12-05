import { NextResponse } from 'next/server';
import Mux from '@mux/mux-node';
import { createClient } from '@supabase/supabase-js';

const mux = new Mux({
  tokenId: process.env.MUX_TOKEN_ID!,
  tokenSecret: process.env.MUX_TOKEN_SECRET!,
});

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    const { teamId, opponent, gameDate } = await request.json();

    // 1. Create a pending game row in Supabase
    const { data: game, error: dbError } = await supabaseAdmin
      .from('games')
      .insert({
        team_id: teamId,
        opponent,
        game_date: gameDate,
        status: 'uploading',
      })
      .select()
      .single();

    if (dbError) throw dbError;

    // 2. Request a Direct Upload URL from Mux, passing game.id in passthrough
    const upload = await mux.video.uploads.create({
      cors_origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      new_asset_settings: {
        playback_policy: ['public'],
        encoding_tier: 'baseline',
        passthrough: game.id,
      },
    });

    return NextResponse.json({
      uploadUrl: upload.url,
      gameId: game.id,
    });
  } catch (error) {
    console.error('Mux upload error:', error);
    return NextResponse.json({ error: 'Failed to initialize upload' }, { status: 500 });
  }
}
