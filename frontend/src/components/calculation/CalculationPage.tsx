import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProject, useUpdateProject } from '@/hooks/useProjects';
import { useTitles, useCreateTitle } from '@/hooks/useTitles';
import { useProjectSummary } from '@/hooks/useProjects';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { formatEUR, formatMinutes } from '@/lib/formatting';
import { ArrowLeft, Plus, Settings, FileDown } from 'lucide-react';
import TitleSection from './TitleSection';
import ExportDialog from '../export/ExportDialog';

export default function CalculationPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const navigate = useNavigate();
  const { data: project } = useProject(projectId);
  const { data: titlesList } = useTitles(projectId);
  const { data: summary } = useProjectSummary(projectId);
  const createTitle = useCreateTitle();
  const updateProject = useUpdateProject();

  const [newTitleName, setNewTitleName] = useState('');
  const [showAddTitle, setShowAddTitle] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [settingsForm, setSettingsForm] = useState({ name: '', customer: '', default_hourly_rate: 120, default_surcharge_percent: 100 });

  if (!project) return <p className="text-muted-foreground p-6">Laden...</p>;

  const handleAddTitle = async () => {
    if (!newTitleName.trim()) return;
    await createTitle.mutateAsync({ project_id: projectId, name: newTitleName.trim() });
    setNewTitleName('');
    setShowAddTitle(false);
  };

  const openSettings = () => {
    setSettingsForm({
      name: project.name,
      customer: project.customer,
      default_hourly_rate: project.default_hourly_rate,
      default_surcharge_percent: Math.round(project.default_surcharge * 100),
    });
    setShowSettings(true);
  };

  const saveSettings = async () => {
    const { default_surcharge_percent, ...rest } = settingsForm;
    await updateProject.mutateAsync({ id: projectId, data: { ...rest, default_surcharge: default_surcharge_percent / 100 } });
    setShowSettings(false);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/projects')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold">{project.name}</h1>
            {project.customer && <p className="text-sm text-muted-foreground">{project.customer}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setShowAddTitle(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Titel
          </Button>
          <Button variant="outline" onClick={() => setShowExport(true)}>
            <FileDown className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button variant="outline" size="icon" onClick={openSettings}>
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Title Sections */}
      {(titlesList || []).length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Noch keine Titel vorhanden. Erstellen Sie einen Titel um Positionen hinzuzufügen.
          </CardContent>
        </Card>
      ) : (
        (titlesList || []).map((title) => (
          <TitleSection key={title.id} title={title} project={project} internalHourlyRate={summary?.internal_hourly_rate} />
        ))
      )}

      {/* Project Summary */}
      {summary && summary.total_vk > 0 && (
        <Card className="border-2 border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Projektübersicht</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">EK Gesamt</p>
                <p className="text-lg font-bold">{formatEUR(summary.total_ek)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">VK Gesamt</p>
                <p className="text-lg font-bold text-primary">{formatEUR(summary.total_vk)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Arbeitszeit</p>
                <p className="text-lg font-bold">{formatMinutes(summary.total_minutes)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Tage (8h)</p>
                <p className="text-lg font-bold">{summary.total_days.toFixed(1)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Wochen (40h)</p>
                <p className="text-lg font-bold">{summary.total_weeks.toFixed(1)}</p>
              </div>
            </div>
            <div className="border-t mt-4 pt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Materialaufschlag</p>
                <p className="text-lg font-bold text-green-600">{formatEUR(summary.material_margin)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Deckungsbeitrag</p>
                <p className="text-lg font-bold text-blue-600">{formatEUR(summary.deckungsbeitrag)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Deckungsbeitrag %</p>
                <p className="text-lg font-bold text-blue-600">{summary.deckungsbeitrag_percent.toFixed(1)} %</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Interne Arbeitskosten: {formatEUR(summary.internal_labor_cost)} ({formatEUR(summary.internal_hourly_rate)}/h)
            </p>
          </CardContent>
        </Card>
      )}

      {/* Add Title Dialog */}
      <Dialog open={showAddTitle} onOpenChange={setShowAddTitle}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Neuer Titel</DialogTitle>
          </DialogHeader>
          <div>
            <Label>Titelname</Label>
            <Input
              value={newTitleName}
              onChange={(e) => setNewTitleName(e.target.value)}
              placeholder="z.B. Erdgeschoss"
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddTitle(); }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddTitle(false)}>Abbrechen</Button>
            <Button onClick={handleAddTitle} disabled={!newTitleName.trim()}>Erstellen</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Projekt-Einstellungen</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Projektname</Label>
              <Input value={settingsForm.name} onChange={(e) => setSettingsForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <Label>Kunde</Label>
              <Input value={settingsForm.customer} onChange={(e) => setSettingsForm(f => ({ ...f, customer: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Standard-Stundenlohn</Label>
                <Input type="number" value={settingsForm.default_hourly_rate} onChange={(e) => setSettingsForm(f => ({ ...f, default_hourly_rate: Number(e.target.value) }))} />
              </div>
              <div>
                <Label>Standard-Aufschlag (%)</Label>
                <Input type="number" step="1" value={settingsForm.default_surcharge_percent} onChange={(e) => setSettingsForm(f => ({ ...f, default_surcharge_percent: Number(e.target.value) }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSettings(false)}>Abbrechen</Button>
            <Button onClick={saveSettings}>Speichern</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Export Dialog */}
      {showExport && <ExportDialog projectId={projectId} projectName={project.name} onClose={() => setShowExport(false)} />}
    </div>
  );
}
