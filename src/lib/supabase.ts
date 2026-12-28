import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Post } from './types';

/**
 * Supabase is optional in the prototype. With no env vars the app runs on the local mock store.
 * When you add them, implement the functions below and call them from the store actions
 * (each store action is named after the operation it will become).
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
export const isSupabaseConfigured = supabase !== null;

export const api = {
  async feed(limit = 30): Promise<Post[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('posts')
      .select('id, author_id, body, media, created_at, like_count, repost_count, comment_count, tags')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id, authorId: r.author_id, text: r.body, media: r.media ?? undefined, createdAt: +new Date(r.created_at),
      likes: r.like_count, reposts: r.repost_count, comments: r.comment_count, tags: r.tags ?? [],
    }));
  },
  async createPost(body: string, media?: Post['media']) {
    if (!supabase) return null;
    // Spam checks and point awards run in the `award_points` database function, not in the client.
    return supabase.from('posts').insert({ body, media }).select().single();
  },
  /** Live notifications: subscribe to inserts for the signed-in user. */
  onNotification(userId: string, cb: (row: unknown) => void) {
    if (!supabase) return () => {};
    const channel = supabase
      .channel('notifications:' + userId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, (p) => cb(p.new))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  },
};
