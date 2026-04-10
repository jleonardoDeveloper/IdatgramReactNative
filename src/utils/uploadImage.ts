import * as FileSystem from 'expo-file-system/legacy';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/**
 * Uploads a local file URI to Supabase Storage and returns the public CDN URL.
 * Uses expo-file-system's uploadAsync which handles local file:// URIs correctly on Android.
 */
export async function uploadImage(
  localUri: string,
  bucket: string,
  path: string
): Promise<string> {
  if (!isSupabaseConfigured()) {
    return localUri;
  }

  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token ?? SUPABASE_ANON_KEY;

  const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`;

  const result = await FileSystem.uploadAsync(uploadUrl, localUri, {
    httpMethod: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'image/jpeg',
      'x-upsert': 'true',
    },
    uploadType: 0, // FileSystemUploadType.BINARY_CONTENT
  });

  if (result.status !== 200 && result.status !== 201) {
    throw new Error(`Upload failed: ${result.body}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
