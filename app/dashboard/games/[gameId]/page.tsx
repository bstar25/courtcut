export const instant = false;

import FilmBreakdownWorkspace from './film-workspace';

export default function GameBreakdownPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  return <FilmBreakdownWorkspace params={params} />;
}
