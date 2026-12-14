import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { kinds,entrySchema,validateCampaign,type Entry } from './pharma';
export const listRecords = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(z.object({kind:z.enum(kinds),q:z.string().max(160).optional(),filter:z.string().max(60).optional(),page:z.number().int().positive().optional()})).handler(async({data,context})=>{
 let query = context.supabase.from(data.kind).select('*',{count:'exact'}).eq('user_id',context.userId);
 if(data.q) query = query.ilike('name',`%${data.q.replace(/[%_]/g,'')}%`);
 if(data.filter && data.filter!=='All' && (data.kind==='campaigns'||data.kind==='projects')) query = query.filter('status','eq',data.filter);
 const offset=((data.page||1)-1)*12;
 const result = await query.order('created_at',{ascending:false}).order('id').range(offset,offset+11);
 if(result.error) throw new Error('Your workspace could not be loaded. Please try again.');
 const entries:Entry[] = (result.data||[]).map(row=>({id:row.id,name:row.name,created_at:row.created_at,fields:Object.fromEntries(Object.entries(row).filter(([key])=>!['id','name','user_id','created_at'].includes(key)).map(([key,value])=>[key,String(value??'')]))}));
 return {entries,count:result.count||0};
});
export const saveRecord = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(entrySchema).handler(async({data,context})=>{
 const f=data.fields; const value=(key:string)=>f[key]||''; const base={name:data.name,user_id:context.userId,...(data.id?{id:data.id}:{})};
 let result;
 switch(data.kind){
 case 'campaigns':{const error=validateCampaign(f);if(error)throw new Error(error);result=await context.supabase.from('campaigns').upsert({...base,product:value('product'),objective:value('objective'),audience:value('audience'),channels:value('channels'),budget:Number(value('budget')||0),start_date:value('start_date')||null,end_date:value('end_date')||null,status:value('status')||'Draft'}).select('id').single();break;}
 case 'projects':result=await context.supabase.from('projects').upsert({...base,category:value('category'),description:value('description'),status:value('status')||'Draft'}).select('id').single();break;
 case 'personas':result=await context.supabase.from('personas').upsert({...base,age_group:value('age_group'),profession:value('profession'),interests:value('interests'),needs:value('needs'),behavior:value('behavior'),preferences:value('preferences')}).select('id').single();break;
 case 'competitor_analyses':result=await context.supabase.from('competitor_analyses').upsert({...base,category:value('category'),positioning:value('positioning'),strengths:value('strengths'),weaknesses:value('weaknesses'),strategy:value('strategy'),opportunities:value('opportunities'),swot:value('swot')}).select('id').single();break;
 case 'generated_content':result=await context.supabase.from('generated_content').upsert({...base,content_type:value('content_type'),language:value('language'),brief:value('brief'),body:value('body'),review_status:'Requires review'}).select('id').single();break;
 }
 if(result.error) throw new Error('Your work could not be saved. Please try again.');
 return result.data;
});
export const deleteRecord=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({kind:z.enum(kinds),id:z.string().uuid()})).handler(async({data,context})=>{const {error}=await context.supabase.from(data.kind).delete().eq('id',data.id).eq('user_id',context.userId);if(error)throw new Error('Could not delete this item.');return {ok:true};});
export const workspaceStats=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{const [projects,campaigns,content]=await Promise.all([context.supabase.from('projects').select('id',{count:'exact',head:true}),context.supabase.from('campaigns').select('id',{count:'exact',head:true}).eq('status','Active'),context.supabase.from('generated_content').select('id',{count:'exact',head:true})]);if(projects.error||campaigns.error||content.error)throw new Error('Could not load totals.');return {projects:projects.count||0,campaigns:campaigns.count||0,content:content.count||0};});
