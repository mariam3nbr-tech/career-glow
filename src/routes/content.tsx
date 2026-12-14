import {createFileRoute} from '@tanstack/react-router';
import {z} from 'zod';
import {Assistant} from '@/components/pharma/assistant';
import {pageMeta} from '@/lib/pharma';
export const Route=createFileRoute('/content')({validateSearch:z.object({brief:z.string().optional(),task:z.string().optional()}),head:()=>pageMeta('Content Studio','Create responsible pharmaceutical marketing strategies and educational content in Arabic and English.'),component:Page});
function Page(){return <Assistant studio={true}/>;}
