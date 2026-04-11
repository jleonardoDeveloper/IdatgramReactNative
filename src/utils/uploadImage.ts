import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

function getMimeType(uri: string): string {
  const ext = uri.split(/[?#]/)[0].split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'png': return 'image/png';
    case 'webp': return 'image/webp';
    case 'gif': return 'image/gif';
    case 'mp4': return 'video/mp4';
    case 'mov': return 'video/quicktime';
    default: return 'image/jpeg';
  }
}

/**
 * Uploads a local file URI to Supabase Storage and returns the public CDN URL.
 * Uses the Supabase JS SDK so auth is handled automatically via the active session.
 */
export async function uploadImage(
  localUri: string,
  bucket: string,
  path: string
): Promise<string> {
  if (!isSupabaseConfigured()) {
    return localUri;
  }

  // Read the file as base64 then convert to ArrayBuffer (required by Supabase JS SDK on RN)
  const base64 = await FileSystem.readAsStringAsync(localUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const arrayBuffer = decode(base64);

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, arrayBuffer, {
      contentType: getMimeType(localUri),
      upsert: true,
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
