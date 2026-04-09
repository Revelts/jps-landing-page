'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import CreateSocialForm from '../components/CreateSocialForm';
import { PageLoading } from '@/components/ui/Loading';

export default function NewSocialPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login?redirect=/social/new');
    }
  }, [user, loading, router]);

  if (loading) {
    return <PageLoading text="Loading..." size="lg" />;
  }

  if (!user) {
    return <PageLoading text="Redirecting to login..." size="lg" />;
  }

  return <CreateSocialForm user={user} />;
}
