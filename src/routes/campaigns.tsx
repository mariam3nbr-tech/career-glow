import {createFileRoute} from '@tanstack/react-router';
import {RecordsPage,recordsSearch} from '@/components/pharma/records';
import {pageMeta} from '@/lib/pharma';
export const Route=createFileRoute('/campaigns')({validateSearch:recordsSearch,head:()=>pageMeta('Campaign Planner','Plan and manage private pharmaceutical marketing work in PharmaMind AI.'),component:Page});
function Page(){return <RecordsPage kind="campaigns"/>;}
