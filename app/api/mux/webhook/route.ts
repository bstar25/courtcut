import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Use Service Role Key here since webhooks come from Mux servers without user cookies
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  const body = await request.json();

  if (body.type === 'video.asset.ready') {
    const asset = body.data;
    const gameId = asset.passthrough;
    const playbackId = asset.playback_ids?.[0]?.id;

    if (gameId && playbackId) {
      await supabaseAdmin
        .from('games')
        .update({
          mux_asset_id: asset.id,
          mux_playback_id: playbackId,
          status: 'ready',
        })
        .eq('id', gameId);
    }
  }

  return NextResponse.json({ received: true });
}
