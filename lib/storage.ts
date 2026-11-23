import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/db';

export async function getSignedFileUrl(storagePath: string, expiresInSeconds: number = 3600): Promise<string> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase.storage
        .from('applicant-documents')
        .createSignedUrl(storagePath, expiresInSeconds);

      if (!error && data?.signedUrl) {
        return data.signedUrl;
      }
    } catch {
      // Fall through
    }
  }

  // Preview fallback
  return `https://navyreserve.mil.ph/files/preview?path=${encodeURIComponent(storagePath)}`;
}
