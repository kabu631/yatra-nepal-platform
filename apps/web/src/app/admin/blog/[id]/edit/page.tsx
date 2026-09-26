'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import BlogEditor from '@/components/admin/blog-editor';
import { Alert, LoadingBlock } from '@/components/admin/ui';
import { useAuth } from '@/lib/auth-context';
import { blogAdminApi, ApiError, type BlogPost } from '@/lib/api';

export default function EditBlogPost() {
  const { token } = useAuth();
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || !id) return;
    blogAdminApi
      .getById(id, token)
      .then(setPost)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load this post.'));
  }, [id, token]);

  if (error) return <Alert>{error}</Alert>;
  if (!post) return <LoadingBlock label="Loading post" />;
  return <BlogEditor post={post} onSave={(payload) => blogAdminApi.update(post.id, payload, token ?? '')} />;
}
