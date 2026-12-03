import type { Metadata } from 'next';
import { MyCharactersPage } from '@/views/MyCharactersPage';

export const metadata: Metadata = { title: 'Characters' };

export default function Page() {
  return <MyCharactersPage />;
}
