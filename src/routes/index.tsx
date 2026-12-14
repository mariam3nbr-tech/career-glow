import {createFileRoute} from '@tanstack/react-router';
import {Dashboard} from '@/components/pharma/dashboard';
import {pageMeta} from '@/lib/pharma';
export const Route=createFileRoute('/')({head:()=>pageMeta('Dashboard','Your pharmaceutical marketing workspace: strategies, campaigns, content and meaningful insights.'),component:Dashboard});
