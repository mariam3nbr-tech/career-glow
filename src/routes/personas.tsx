import {createFileRoute} from '@tanstack/react-router';
import {RecordsPage,recordsSearch} from '@/components/pharma/records';
import {pageMeta} from '@/lib/pharma';
export const Route=createFileRoute('/personas')({validateSearch:recordsSearch,head:()=>pageMeta('Customer Personas','Plan and manage private pharmaceutical marketing work in PharmaMind AI.'),component:Page});
function Page(){return <RecordsPage kind="personas"/>;}
