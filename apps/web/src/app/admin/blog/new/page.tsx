'use client';

import BlogEditor from '@/components/admin/blog-editor';
import { useAuth } from '@/lib/auth-context';
import { blogAdminApi } from '@/lib/api';

export default function NewBlogPost() {
  const { token } = useAuth();
  return <BlogEditor onSave={(payload) => blogAdminApi.create(payload, token ?? '')} />;
}
