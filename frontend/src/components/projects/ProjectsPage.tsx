import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProjects, useCreateProject, useDeleteProject, useDuplicateProject } from '@/hooks/useProjects';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatEUR } from '@/lib/formatting';
import { Plus, Trash2, Copy, ArrowRight } from 'lucide-react';

export default function ProjectsPage() {
  const { data: projectsList, isLoading } = useProjects();
  const createMutation = useCreateProject();
  const deleteMutation = useDeleteProject();
  const duplicateMutation = useDuplicateProject();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', customer: '', default_hourly_rate: 120, default_surcharge_percent: 100 });

  const handleCreate = async () => {
    const { default_surcharge_percent, ...rest } = form;
    const result = await createMutation.mutateAsync({ ...rest, default_surcharge: default_surcharge_percent / 100 });
    setShowCreate(false);
    setForm({ name: '', customer: '', default_hourly_rate: 120, default_surcharge_percent: 100 });
    navigate(`/projects/${result.id}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Projekte</h1>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Neues Projekt
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Kunde</TableHead>
                <TableHead className="text-center">Titel</TableHead>
                <TableHead className="text-right">Gesamtwert</TableHead>
                <TableHead className="text-right">Erstellt</TableHead>
                <TableHead className="w-[140px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Laden...</TableCell>
                </TableRow>
              ) : (projectsList || []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    Noch keine Projekte vorhanden.
                  </TableCell>
                </TableRow>
              ) : (
                (projectsList || []).map((project) => (
                  <TableRow key={project.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/projects/${project.id}`)}>
                    <TableCell className="font-medium">{project.name}</TableCell>
                    <TableCell>{project.customer || '-'}</TableCell>
                    <TableCell className="text-center">{project.title_count || 0}</TableCell>
                    <TableCell className="text-right">{formatEUR(project.total_vk || 0)}</TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {new Date(project.created_at).toLocaleDateString('de-DE')}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" onClick={() => duplicateMutation.mutate(project.id)} title="Duplizieren">
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (confirm('Projekt wirklich löschen?')) deleteMutation.mutate(project.id);
                          }}
                          title="Löschen"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                        <Link to={`/projects/${project.id}`}>
                          <Button variant="ghost" size="icon" title="Öffnen">
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Neues Projekt</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Projektname</Label>
              <Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="z.B. Neubau Musterstraße" />
            </div>
            <div>
              <Label>Kunde</Label>
              <Input value={form.customer} onChange={(e) => setForm(f => ({ ...f, customer: e.target.value }))} placeholder="z.B. Firma Muster GmbH" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Standard-Stundenlohn</Label>
                <Input type="number" value={form.default_hourly_rate} onChange={(e) => setForm(f => ({ ...f, default_hourly_rate: Number(e.target.value) }))} />
              </div>
              <div>
                <Label>Standard-Aufschlag (%)</Label>
                <Input type="number" step="1" value={form.default_surcharge_percent} onChange={(e) => setForm(f => ({ ...f, default_surcharge_percent: Number(e.target.value) }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Abbrechen</Button>
            <Button onClick={handleCreate} disabled={!form.name}>Erstellen</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
