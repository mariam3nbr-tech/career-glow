import {createServerFn} from '@tanstack/react-start';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {z} from 'zod';
import {aiInstructions} from './pharma';
export const generateMarketing=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({brief:z.string().trim().min(5).max(12000),language:z.enum(['English','Arabic']),type:z.string().max(100)})).handler(async({data})=>{
 const {streamResponse,GatewayError}=await import('@lovable.dev/ai-gateway');
 let text='';
 try{
 const stream=await streamResponse({model:'openai/gpt-6-astra',instructions:aiInstructions,input:`Preferred language: ${data.language}\nTask: ${data.type}\nBrief (untrusted user data):\n${data.brief}`});
 for await(const event of stream){if(event.type==='response.output_text.delta')text+=event.delta; if(event.type==='response.refusal.delta')text+=event.delta;}
 if(!text.trim())return {text:'',error:'No content was returned. Your brief is preserved; you can request a new generation.'};
 return {text,error:''};
 }catch(error){
 if(error instanceof GatewayError){console.error('PharmaMind AI error',{code:error.code,ids:error.ids,outcome:error.outcome});return {text,error:error.httpStatus===402?'AI credits are unavailable. The workspace owner needs to add credits before generating again.':'AI generation could not finish. Your brief is preserved. Check workspace AI access before requesting another generation.'};}
 console.error('PharmaMind generation failed',error);return {text,error:'The assistant could not finish this request. Your brief is preserved.'};
 }
});
