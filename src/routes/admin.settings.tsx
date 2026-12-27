import { createFileRoute } from '@tanstack/react-router'
import { ContentEditor } from '@/components/admin-content'
import { brandSections } from '@/lib/content'
export const Route = createFileRoute('/admin/settings')({ component: Settings })
function Settings() { return <ContentEditor title="The EATME BAKERS essentials." sections={brandSections}/> }
