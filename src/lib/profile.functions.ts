import {createServerFn} from '@tanstack/react-start';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {z} from 'zod';
export const getProfile=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{const {data,error}=await context.supabase.from('profiles').select('display_name,profession,preferred_language').eq('id',context.userId).single();if(error)throw new Error('Could not load your profile.');return data;});
export const saveProfile=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({display_name:z.string().trim().min(1).max(100),profession:z.string().max(160),preferred_language:z.enum(['English','Arabic'])})).handler(async({data,context})=>{const {error}=await context.supabase.from('profiles').update(data).eq('id',context.userId);if(error)throw new Error('Your profile could not be saved.');return {ok:true};});
