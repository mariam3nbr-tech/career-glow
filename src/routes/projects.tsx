import {createFileRoute} from '@tanstack/react-router';
import {RecordsPage,recordsSearch} from '@/components/pharma/records';
import {pageMeta} from '@/lib/pharma';
export const Route=createFileRoute('/projects')({validateSearch:recordsSearch,head:()=>pageMeta('My Projects','Plan and manage private pharmaceutical marketing work in PharmaMind AI.'),component:Page});
function Page(){return <RecordsPage kind="projects"/>;}
