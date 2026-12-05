export const instant = false;

import SharedPlaylistPage from './shared-playlist';

export default function SharePage({
  params,
}: {
  params: Promise<{ playlistId: string }>;
}) {
  return <SharedPlaylistPage params={params} />;
}
