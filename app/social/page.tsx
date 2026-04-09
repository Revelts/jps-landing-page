import { Metadata } from 'next';
import { SocialList } from './components/SocialList';
import { generateMetadata } from '@/lib/metadata';

export const metadata: Metadata = generateMetadata({
  title: 'Social Meets Jakarta - Host & Join Table with JPS Members',
  description:
    'Temukan dan bergabung dengan social meet yang dihost oleh member Jakarta Party Squad. Cari meja, spot, dan vibes yang cocok untukmu!',
  keywords:
    'social meet jakarta, host table jakarta, join table jakarta, jakarta party squad social, nightlife social jakarta',
  canonical: '/social',
});

export default function SocialPage() {
  return <SocialList />;
}
