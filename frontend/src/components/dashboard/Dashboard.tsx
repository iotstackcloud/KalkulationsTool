import { Link } from 'react-router-dom';
import { useProjects } from '@/hooks/useProjects';
import { usePriceLists } from '@/hooks/usePriceLists';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatEUR } from '@/lib/formatting';
import { FolderOpen, FileSpreadsheet, Plus, ArrowRight } from 'lucide-react';

export default function Dashboard() {
  const { data: projectsList } = useProjects();
  const { data: priceListsList } = usePriceLists();

  const recentProjects = (projectsList || []).slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link to="/projects">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Neues Projekt
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Projekte</CardTitle>
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{projectsList?.length ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Preislisten</CardTitle>
            <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{priceListsList?.length ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Gesamtwert</CardTitle>
            <span className="text-muted-foreground text-sm font-bold">EUR</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatEUR((projectsList || []).reduce((sum, p) => sum + (p.total_vk || 0), 0))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Letzte Projekte</CardTitle>
            <Link to="/projects" className="text-sm text-primary hover:underline flex items-center gap-1">
              Alle anzeigen <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {recentProjects.length === 0 ? (
            <p className="text-muted-foreground text-sm">Noch keine Projekte vorhanden.</p>
          ) : (
            <div className="space-y-2">
              {recentProjects.map((project) => (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors"
                >
                  <div>
                    <div className="font-medium">{project.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {project.customer || 'Kein Kunde'} &middot; {project.title_count || 0} Titel
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{formatEUR(project.total_vk || 0)}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
