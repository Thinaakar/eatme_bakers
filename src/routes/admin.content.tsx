import { createFileRoute } from '@tanstack/react-router'
import { ContentEditor } from '@/components/admin-content'
import { contentSections } from '@/lib/content'
export const Route = createFileRoute('/admin/content')({ component: Content })
function Content() { return <ContentEditor title="Every word. Every detail." sections={contentSections}/> }
