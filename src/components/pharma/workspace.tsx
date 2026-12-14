import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {useQuery,useQueryClient,useMutation} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import type {User} from '@supabase/supabase-js';
import {supabase} from '@/integrations/supabase/client';
import {demoEntries,type Entry,type Kind} from '@/lib/pharma';
import {listRecords,saveRecord,deleteRecord} from '@/lib/records.functions';
import {toast} from 'sonner';
const WorkspaceContext=createContext<{user:User|null;ready:boolean;demo:boolean;setDemo:(v:boolean)=>void;samples:Record<Kind,Entry[]>;setSamples:React.Dispatch<React.SetStateAction<Record<Kind,Entry[]>>>}>({user:null,ready:false,demo:true,setDemo:()=>{},samples:demoEntries,setSamples:()=>{}});
export function WorkspaceProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null);const [ready,setReady]=useState(false);const [demo,setDemo]=useState(true);const [samples,setSamples]=useState(demoEntries);const qc=useQueryClient();
 useEffect(()=>{let active=true;supabase.auth.getSession().then(({data})=>{if(active){setUser(data.session?.user||null);setDemo(!data.session);setReady(true);}});const {data}=supabase.auth.onAuthStateChange((event,session)=>{if(!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event))return;setUser(session?.user||null);setDemo(!session);if(event==='SIGNED_OUT')qc.clear();else qc.invalidateQueries();});return()=>{active=false;data.subscription.unsubscribe();};},[qc]);
 return <WorkspaceContext.Provider value={{user,ready,demo,setDemo,samples,setSamples}}>{children}</WorkspaceContext.Provider>;
}
export const useWorkspace=()=>useContext(WorkspaceContext);
export function useRecords(kind:Kind,q='',filter='All',page=1){
 const {user,demo,samples,setSamples}=useWorkspace();const qc=useQueryClient();const list=useServerFn(listRecords);const save=useServerFn(saveRecord);const remove=useServerFn(deleteRecord);
 const query=useQuery({queryKey:['records',user?.id,kind,q,filter,page],queryFn:()=>list({data:{kind,q,filter,page}}),enabled:!!user&&!demo});
 const saveMutation=useMutation({mutationFn:async(data:{id?:string;name:string;fields:Record<string,string>})=>{if(demo){const entry:Entry={id:data.id||crypto.randomUUID(),name:data.name,fields:data.fields,created_at:new Date().toISOString()};setSamples(old=>({...old,[kind]:data.id?old[kind].map(item=>item.id===data.id?entry:item):[entry,...old[kind]]}));return;}await save({data:{kind,...data}});},onSuccess:()=>{qc.invalidateQueries({queryKey:['records']});qc.invalidateQueries({queryKey:['stats']});toast.success(demo?'Saved in this demo session. Sign in for permanent storage.':'Saved to your private workspace.');},onError:(e)=>toast.error(e.message)});
 const deleteMutation=useMutation({mutationFn:async(id:string)=>{if(demo){setSamples(old=>({...old,[kind]:old[kind].filter(item=>item.id!==id)}));return;}await remove({data:{kind,id}});},onSuccess:()=>{qc.invalidateQueries({queryKey:['records']});qc.invalidateQueries({queryKey:['stats']});toast.success('Item deleted.');},onError:e=>toast.error(e.message)});
 const matched=samples[kind].filter(item=>item.name.toLowerCase().includes(q.toLowerCase())&&(filter==='All'||item.fields['status']===filter));
 return {entries:demo?matched.slice((page-1)*12,page*12):(query.data?.entries||[]),count:demo?matched.length:(query.data?.count||0),loading:!demo&&query.isPending,error:query.error,refetch:query.refetch,save:saveMutation,remove:deleteMutation};
}
