import { useState } from 'react';
import { useLineItems, useCreateLineItem, useUpdateLineItem, useDeleteLineItem } from '@/hooks/useLineItems';
import { useUpdateTitle, useDeleteTitle } from '@/hooks/useTitles';
import { useArticleSearch } from '@/hooks/useArticles';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatEUR } from '@/lib/formatting';
import { calcLineItem } from '@/lib/calculations';
import { ChevronDown, ChevronRight, Pencil, Trash2, Plus, Check, X, Search } from 'lucide-react';
import type { Title, Project, LineItem } from '@/types';

interface Props {
  title: Title;
  project: Project;
  internalHourlyRate?: number;
}

// Convert internal surcharge (1 = 100%) to percent for display
function surchargeToPercent(s: number): number {
  return Math.round(s * 100);
}

// Convert user-entered percent to internal surcharge
function percentToSurcharge(p: number): number {
  return p / 100;
}

export default function TitleSection({ title, project, internalHourlyRate }: Props) {
  const { data: items } = useLineItems(title.id);
  const createItem = useCreateLineItem();
  const updateItem = useUpdateLineItem();
  const deleteItem = useDeleteLineItem(title.id);
  const updateTitle = useUpdateTitle();
  const deleteTitle = useDeleteTitle(title.project_id);

  const [collapsed, setCollapsed] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleName, setTitleName] = useState(title.name);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [editSurchargePercent, setEditSurchargePercent] = useState(100);
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({
    article_number: '', description: '', quantity: 1,
    ek: 0, surchargePercent: surchargeToPercent(project.default_surcharge),
    time_minutes: 0, hourly_rate: project.default_hourly_rate,
  });
  const [articleSearch, setArticleSearch] = useState('');
  const [showArticleResults, setShowArticleResults] = useState(false);
  const { data: searchResults } = useArticleSearch(articleSearch);

  // Calculate title totals
  const lineItems = items || [];
  let totalVk = 0;
  let totalMinutes = 0;
  let totalEk = 0;
  let materialMargin = 0;
  for (const item of lineItems) {
    const c = calcLineItem(item);
    totalVk += c.vk_total;
    totalMinutes += c.time_total;
    totalEk += item.ek * item.quantity;
    const vkMaterial = item.ek * (1 + item.surcharge);
    materialMargin += (vkMaterial - item.ek) * item.quantity;
  }
  const internalLaborCost = internalHourlyRate != null ? (totalMinutes / 60) * internalHourlyRate : 0;
  const deckungsbeitrag = internalHourlyRate != null ? totalVk - totalEk - internalLaborCost : 0;
  const deckungsbeitragPercent = totalVk ? (deckungsbeitrag / totalVk) * 100 : 0;

  const saveTitleName = async () => {
    await updateTitle.mutateAsync({ id: title.id, data: { name: titleName } });
    setEditingTitle(false);
  };

  const startEdit = (item: LineItem) => {
    setEditingItemId(item.id);
    setEditSurchargePercent(surchargeToPercent(item.surcharge));
    setEditForm({
      article_number: item.article_number,
      description: item.description,
      quantity: item.quantity,
      ek: item.ek,
      surcharge: item.surcharge,
      time_minutes: item.time_minutes,
      hourly_rate: item.hourly_rate,
    });
  };

  const saveEdit = async () => {
    if (editingItemId == null) return;
    await updateItem.mutateAsync({ id: editingItemId, data: editForm });
    setEditingItemId(null);
  };

  const handleAdd = async () => {
    const { surchargePercent, ...rest } = addForm;
    await createItem.mutateAsync({
      title_id: title.id,
      ...rest,
      surcharge: percentToSurcharge(surchargePercent),
    });
    setAddForm({
      article_number: '', description: '', quantity: 1,
      ek: 0, surchargePercent: surchargeToPercent(project.default_surcharge),
      time_minutes: 0, hourly_rate: project.default_hourly_rate,
    });
    setShowAdd(false);
  };

  const selectArticle = (article: any) => {
    setAddForm(f => ({
      ...f,
      article_number: article.article_number,
      description: article.description,
      ek: article.ek,
    }));
    setArticleSearch('');
    setShowArticleResults(false);
  };

  // For live preview in add form
  const addPreview = calcLineItem({
    ek: addForm.ek,
    surcharge: percentToSurcharge(addForm.surchargePercent),
    time_minutes: addForm.time_minutes,
    hourly_rate: addForm.hourly_rate,
    quantity: addForm.quantity,
  });

  return (
    <Card>
      <CardHeader className="py-3 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setCollapsed(!collapsed)} className="h-7 w-7">
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
          {editingTitle ? (
            <div className="flex items-center gap-1">
              <Input
                value={titleName}
                onChange={(e) => setTitleName(e.target.value)}
                className="h-7 w-48"
                onKeyDown={(e) => { if (e.key === 'Enter') saveTitleName(); if (e.key === 'Escape') setEditingTitle(false); }}
                autoFocus
              />
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={saveTitleName}><Check className="h-3 w-3" /></Button>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingTitle(false)}><X className="h-3 w-3" /></Button>
            </div>
          ) : (
            <span className="font-semibold cursor-pointer" onDoubleClick={() => setEditingTitle(true)}>{title.name}</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{lineItems.length} Positionen</span>
          <span className="text-sm font-medium">{formatEUR(totalVk)}</span>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingTitle(true)}>
            <Pencil className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost" size="icon" className="h-7 w-7"
            onClick={() => { if (confirm(`Titel "${title.name}" wirklich löschen?`)) deleteTitle.mutate(title.id); }}
          >
            <Trash2 className="h-3 w-3 text-destructive" />
          </Button>
        </div>
      </CardHeader>

      {!collapsed && (
        <CardContent className="pt-0 px-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y bg-muted/50">
                  <th className="px-3 py-2 text-left font-medium w-[100px]">Art.-Nr.</th>
                  <th className="px-3 py-2 text-left font-medium">Beschreibung</th>
                  <th className="px-3 py-2 text-right font-medium w-[60px]">Anz.</th>
                  <th className="px-3 py-2 text-right font-medium w-[90px]">EK</th>
                  <th className="px-3 py-2 text-right font-medium w-[80px]">Aufschl. %</th>
                  <th className="px-3 py-2 text-right font-medium w-[90px]">VK</th>
                  <th className="px-3 py-2 text-right font-medium w-[70px]">AZ Min</th>
                  <th className="px-3 py-2 text-right font-medium w-[90px]">Std.Lohn</th>
                  <th className="px-3 py-2 text-right font-medium w-[90px]">Lohn</th>
                  <th className="px-3 py-2 text-right font-medium w-[90px]">GP/Stk.</th>
                  <th className="px-3 py-2 text-right font-medium w-[100px]">VK Ges.</th>
                  <th className="px-3 py-2 w-[60px]"></th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((item) => {
                  const c = calcLineItem(item);
                  const isEditing = editingItemId === item.id;
                  const editC = isEditing ? calcLineItem(editForm) : null;
                  return (
                    <tr key={item.id} className="border-b hover:bg-muted/30" onDoubleClick={() => startEdit(item)}>
                      <td className="px-3 py-1.5">
                        {isEditing ? <Input className="h-7 text-xs" value={editForm.article_number} onChange={(e) => setEditForm((f: any) => ({ ...f, article_number: e.target.value }))} /> : <span className="font-mono text-xs">{item.article_number}</span>}
                      </td>
                      <td className="px-3 py-1.5">
                        {isEditing ? <Input className="h-7 text-xs" value={editForm.description} onChange={(e) => setEditForm((f: any) => ({ ...f, description: e.target.value }))} /> : item.description}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {isEditing ? <Input type="number" className="h-7 text-xs w-16 ml-auto" value={editForm.quantity} onChange={(e) => setEditForm((f: any) => ({ ...f, quantity: Number(e.target.value) }))} /> : item.quantity}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {isEditing ? <Input type="number" step="0.01" className="h-7 text-xs w-20 ml-auto" value={editForm.ek} onChange={(e) => setEditForm((f: any) => ({ ...f, ek: Number(e.target.value) }))} /> : formatEUR(item.ek)}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {isEditing ? (
                          <Input
                            type="number" step="1" className="h-7 text-xs w-16 ml-auto"
                            value={editSurchargePercent}
                            onChange={(e) => {
                              const pct = Number(e.target.value);
                              setEditSurchargePercent(pct);
                              setEditForm((f: any) => ({ ...f, surcharge: percentToSurcharge(pct) }));
                            }}
                          />
                        ) : `${surchargeToPercent(item.surcharge)}%`}
                      </td>
                      <td className="px-3 py-1.5 text-right text-muted-foreground">
                        {formatEUR(isEditing ? editC!.vk : c.vk)}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {isEditing ? <Input type="number" className="h-7 text-xs w-16 ml-auto" value={editForm.time_minutes} onChange={(e) => setEditForm((f: any) => ({ ...f, time_minutes: Number(e.target.value) }))} /> : item.time_minutes}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {isEditing ? <Input type="number" className="h-7 text-xs w-20 ml-auto" value={editForm.hourly_rate} onChange={(e) => setEditForm((f: any) => ({ ...f, hourly_rate: Number(e.target.value) }))} /> : formatEUR(item.hourly_rate)}
                      </td>
                      <td className="px-3 py-1.5 text-right text-muted-foreground">
                        {formatEUR(isEditing ? editC!.labor : c.labor)}
                      </td>
                      <td className="px-3 py-1.5 text-right text-muted-foreground">
                        {formatEUR(isEditing ? editC!.gp_unit : c.gp_unit)}
                      </td>
                      <td className="px-3 py-1.5 text-right font-medium">
                        {formatEUR(isEditing ? editC!.vk_total : c.vk_total)}
                      </td>
                      <td className="px-3 py-1.5">
                        {isEditing ? (
                          <div className="flex gap-0.5">
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={saveEdit}><Check className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingItemId(null)}><X className="h-3 w-3" /></Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost" size="icon" className="h-6 w-6"
                            onClick={() => { if (confirm('Position löschen?')) deleteItem.mutate(item.id); }}
                          >
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {/* Subtotals */}
              {lineItems.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 bg-muted/50 font-medium">
                    <td className="px-3 py-2" colSpan={5}>Zwischensumme</td>
                    <td className="px-3 py-2 text-right" colSpan={5}></td>
                    <td className="px-3 py-2 text-right">{formatEUR(totalVk)}</td>
                    <td></td>
                  </tr>
                  <tr className="bg-muted/30 text-xs">
                    <td className="px-3 py-1" colSpan={5}>
                      <span className="text-green-600 font-medium">Materialaufschlag: {formatEUR(materialMargin)}</span>
                      {internalHourlyRate != null && (
                        <>
                          <span className="mx-3 text-muted-foreground">|</span>
                          <span className="text-blue-600 font-medium">DB: {formatEUR(deckungsbeitrag)} ({deckungsbeitragPercent.toFixed(1)} %)</span>
                        </>
                      )}
                    </td>
                    <td colSpan={7}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* Add Row */}
          <div className="px-3 py-2 border-t">
            {showAdd ? (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Artikel suchen..."
                    value={articleSearch}
                    onChange={(e) => { setArticleSearch(e.target.value); setShowArticleResults(true); }}
                    onFocus={() => setShowArticleResults(true)}
                    className="pl-8 h-8 text-sm"
                  />
                  {showArticleResults && searchResults && searchResults.length > 0 && (
                    <div className="absolute z-10 w-full bg-white border rounded-md shadow-lg mt-1 max-h-48 overflow-y-auto">
                      {searchResults.map((a: any) => (
                        <div
                          key={a.id}
                          className="px-3 py-2 hover:bg-muted cursor-pointer text-sm"
                          onClick={() => selectArticle(a)}
                        >
                          <span className="font-mono">{a.article_number}</span>
                          <span className="mx-2 text-muted-foreground">-</span>
                          <span>{a.description}</span>
                          <span className="ml-2 text-muted-foreground">{formatEUR(a.ek)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-8 gap-1 items-end">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Art.-Nr.</label>
                    <Input value={addForm.article_number} onChange={(e) => setAddForm(f => ({ ...f, article_number: e.target.value }))} className="h-8 text-xs" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-muted-foreground mb-1 block">Beschreibung</label>
                    <Input value={addForm.description} onChange={(e) => setAddForm(f => ({ ...f, description: e.target.value }))} className="h-8 text-xs" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Anzahl</label>
                    <Input type="number" value={addForm.quantity} onChange={(e) => setAddForm(f => ({ ...f, quantity: Number(e.target.value) }))} className="h-8 text-xs" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">EK</label>
                    <Input type="number" step="0.01" value={addForm.ek} onChange={(e) => setAddForm(f => ({ ...f, ek: Number(e.target.value) }))} className="h-8 text-xs" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Aufschlag %</label>
                    <Input type="number" step="1" value={addForm.surchargePercent} onChange={(e) => setAddForm(f => ({ ...f, surchargePercent: Number(e.target.value) }))} className="h-8 text-xs" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">AZ Minuten</label>
                    <Input type="number" value={addForm.time_minutes} onChange={(e) => setAddForm(f => ({ ...f, time_minutes: Number(e.target.value) }))} className="h-8 text-xs" />
                  </div>
                  <div className="flex gap-1 items-end">
                    <Button size="sm" className="h-8" onClick={handleAdd}><Check className="h-3 w-3" /></Button>
                    <Button size="sm" variant="ghost" className="h-8" onClick={() => setShowAdd(false)}><X className="h-3 w-3" /></Button>
                  </div>
                </div>
                {/* Live preview of calculated values */}
                {addForm.ek > 0 && (
                  <div className="flex gap-4 text-xs text-muted-foreground pl-1">
                    <span>VK: {formatEUR(addPreview.vk)}</span>
                    {addForm.time_minutes > 0 && <span>Lohn: {formatEUR(addPreview.labor)}</span>}
                    <span>GP/Stk.: {formatEUR(addPreview.gp_unit)}</span>
                    <span className="font-medium text-foreground">VK Gesamt: {formatEUR(addPreview.vk_total)}</span>
                  </div>
                )}
              </div>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setShowAdd(true)} className="text-muted-foreground">
                <Plus className="mr-1 h-3 w-3" />
                Position hinzufügen
              </Button>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
